"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BRAND, CONTACT_MARQUEE_ITEMS, CONTACT_ROLES } from "@/data/portfolio";
import { SwapText } from "./SwapText";
import { soundEngine } from "@/lib/sound";

gsap.registerPlugin(ScrollTrigger);

interface ContactFooterProps {
  onBackToTop: () => void;
}

export const ContactFooter = React.memo(function ContactFooter({ onBackToTop }: ContactFooterProps) {
  const [roleIdx, setRoleIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [amsTime, setAmsTime] = useState("12:00");
  const [badgeAngle, setBadgeAngle] = useState(0);
  const [measureHeight, setMeasureHeight] = useState(132);
  const [measureLeft, setMeasureLeft] = useState(0);

  const draggingBadgeRef = useRef(false);
  const lastXRef = useRef(0);

  const lockupRef = useRef<HTMLDivElement>(null);
  const sigNameRef = useRef<HTMLDivElement>(null);
  const dotCanvasRef = useRef<HTMLCanvasElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);

  // Rotate available role mask
  useEffect(() => {
    const id = window.setInterval(() => {
      setRoleIdx((v) => (v + 1) % CONTACT_ROLES.length);
    }, 2000);
    return () => window.clearInterval(id);
  }, []);

  // Live clock
  useEffect(() => {
    const updateClock = () => {
      try {
        const now = new Date();
        const fmt = new Intl.DateTimeFormat("en-GB", {
          timeZone: BRAND.timeZone,
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(now);
        setAmsTime(fmt);
      } catch {
        setAmsTime("12:00");
      }
    };
    updateClock();
    const id = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Exact diegogomes.nl particle dot-matrix canvas (scroll assembly + mouse wake physics)
  useEffect(() => {
    const lockupEl = lockupRef.current;
    const nameEl = sigNameRef.current;
    const canvas = dotCanvasRef.current;
    if (!lockupEl || !nameEl || !canvas) return;

    let count = 0;
    let homeX = new Float32Array(0);
    let homeY = new Float32Array(0);
    let scatterX = new Float32Array(0);
    let scatterY = new Float32Array(0);
    let delayArr = new Float32Array(0);
    let xArr = new Float32Array(0);
    let yArr = new Float32Array(0);
    let vxArr = new Float32Array(0);
    let vyArr = new Float32Array(0);

    let canvasW = 0;
    let canvasH = 0;
    let padX = 0;
    let padY = 0;
    let hPitch = 3;
    let fontSizePx = 160;
    let imgData: ImageData | null = null;
    let buf32: Uint32Array | null = null;

    let formed = false;
    let pointerActive = false;
    let pointerX = 0;
    let pointerY = 0;
    let prevPointerX = 0;
    let prevPointerY = 0;
    let velX = 0;
    let velY = 0;
    let settledFrames = 0;
    let physicsRaf = 0;
    let scrollProgress = 0;
    let hasScattered = false;

    // 0xAABBGGRR little-endian colors for Uint32Array
    const COLOR_WHITE = 0xffffffff;
    const COLOR_CANVAS = 0xfff1eced; // #EDECF1

    const drawDot = (
      cx: number,
      cy: number,
      size: number,
      col: number
    ) => {
      if (!buf32) return;
      const x0 = cx | 0;
      const y0 = cy | 0;
      if (x0 < 0 || y0 < 0 || x0 + size > canvasW || y0 + size > canvasH) return;
      for (let dy = 0; dy < size; dy++) {
        const row = (y0 + dy) * canvasW;
        for (let dx = 0; dx < size; dx++) {
          buf32[row + x0 + dx] = col;
        }
      }
    };

    const drawStatic = () => {
      if (!buf32 || !imgData) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      buf32.fill(0);
      const restSize = Math.max(1, hPitch - 1);
      for (let i = 0; i < count; i++) {
        drawDot(homeX[i], homeY[i], restSize, COLOR_CANVAS);
      }
      ctx.putImageData(imgData, 0, 0);
    };

    const renderForm = (progress: number) => {
      if (!buf32 || !imgData) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const docBottomDist =
        document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
      const p = docBottomDist < 3 ? 1 : Math.max(0, Math.min(1, progress));
      scrollProgress = p;

      if (p >= 0.985) {
        if (!formed) {
          formed = true;
          for (let i = 0; i < count; i++) {
            xArr[i] = homeX[i];
            yArr[i] = homeY[i];
            vxArr[i] = 0;
            vyArr[i] = 0;
          }
          drawStatic();
        }
        return;
      }

      formed = false;
      buf32.fill(0);
      const restSize = Math.max(1, hPitch - 1);
      for (let i = 0; i < count; i++) {
        const t = Math.max(0, Math.min(1, (p - delayArr[i]) / 0.48));
        const eased = 1 - Math.pow(1 - t, 3);
        const cx = (scatterX[i] + (homeX[i] - scatterX[i]) * eased) | 0;
        const cy = (scatterY[i] + (homeY[i] - scatterY[i]) * eased) | 0;
        xArr[i] = cx;
        yArr[i] = cy;
        drawDot(cx, cy, restSize, t < 0.9 ? COLOR_WHITE : COLOR_CANVAS);
      }
      ctx.putImageData(imgData, 0, 0);
    };

    const physicsTick = () => {
      if (!formed) {
        physicsRaf = 0;
        return;
      }
      if (!buf32 || !imgData) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const R = Math.max(90, fontSizePx * 0.6);
      const rawDx = pointerActive
        ? Math.max(-45, Math.min(45, pointerX - prevPointerX))
        : 0;
      const rawDy = pointerActive
        ? Math.max(-45, Math.min(45, pointerY - prevPointerY))
        : 0;
      prevPointerX = pointerX;
      prevPointerY = pointerY;

      velX = velX * 0.45 + rawDx * 0.55;
      velY = velY * 0.45 + rawDy * 0.55;

      buf32.fill(0);
      const restSize = Math.max(1, hPitch - 1);
      let anyMoving = false;
      let fastCount = 0;

      for (let i = 0; i < count; i++) {
        if (pointerActive) {
          const dx = xArr[i] - pointerX;
          const dy = yArr[i] - pointerY;
          const d2 = dx * dx + dy * dy;
          if (d2 < R * R && d2 > 0.01) {
            const dist = Math.sqrt(d2);
            const falloff = 1 - dist / R;
            const falloffSq = falloff * falloff;
            vxArr[i] += velX * falloffSq * 0.34 + (dx / dist) * falloff * 1.1;
            vyArr[i] += velY * falloffSq * 0.34 + (dy / dist) * falloff * 1.1;
          }
        }

        vxArr[i] = (vxArr[i] + (homeX[i] - xArr[i]) * 0.045) * 0.925;
        vyArr[i] = (vyArr[i] + (homeY[i] - yArr[i]) * 0.045) * 0.925;
        xArr[i] += vxArr[i];
        yArr[i] += vyArr[i];

        const speed = Math.abs(vxArr[i]) + Math.abs(vyArr[i]);
        const disp =
          Math.abs(xArr[i] - homeX[i]) + Math.abs(yArr[i] - homeY[i]);

        if (speed > 0.05 || disp > 0.3) anyMoving = true;
        if (speed > 1.2) fastCount += 1;

        if (speed > 1.2) {
          drawDot(xArr[i], yArr[i], hPitch, COLOR_WHITE);
        } else {
          drawDot(xArr[i], yArr[i], restSize, COLOR_CANVAS);
        }
      }

      ctx.putImageData(imgData, 0, 0);

      if (fastCount > 10) {
        const ptrSpeed = Math.hypot(velX, velY);
        soundEngine.ui(
          "scatter",
          Math.max(0, Math.min(1, pointerX / Math.max(1, canvasW))),
          Math.min(2, 1 + ptrSpeed / 30)
        );
        hasScattered = true;
      }

      if (!pointerActive && !anyMoving) {
        settledFrames += 1;
        if (settledFrames > 10) {
          if (hasScattered) {
            soundEngine.ui("settle", Math.max(0, Math.min(1, (pointerX - padX) / Math.max(1, canvasW))));
            hasScattered = false;
          }
          physicsRaf = 0;
          drawStatic();
          return;
        }
      } else {
        settledFrames = 0;
      }

      physicsRaf = requestAnimationFrame(physicsTick);
    };

    const startPhysics = () => {
      if (!formed || physicsRaf) return;
      settledFrames = 0;
      physicsRaf = requestAnimationFrame(physicsTick);
    };

    const buildGrid = () => {
      const style = window.getComputedStyle(nameEl);
      fontSizePx = parseFloat(style.fontSize) || 160;
      hPitch = Math.max(2, Math.round(fontSizePx / 70));

      const nameRect = nameEl.getBoundingClientRect();
      const lockRect = lockupEl.getBoundingClientRect();
      const w = Math.max(200, Math.round(nameRect.width));
      const h = Math.max(60, Math.round(nameRect.height));

      padX = Math.round(w * 0.04);
      padY = Math.round(h * 0.42);
      canvasW = w + padX * 2;
      canvasH = h + padY * 2;

      canvas.width = canvasW;
      canvas.height = canvasH;
      canvas.style.width = `${canvasW}px`;
      canvas.style.height = `${canvasH}px`;
      canvas.style.left = `${-padX}px`;
      canvas.style.top = `${-padY}px`;

      // Position left measurement bracket cleanly inside viewport margin
      const capH = Math.round(fontSizePx * 0.74);
      setMeasureHeight(capH);
      const mWidth = measureRef.current?.offsetWidth || 38;
      const relLeft = Math.round(nameRect.left - lockRect.left - mWidth - 12);
      setMeasureLeft(Math.max(-window.innerWidth * 0.04 + 4, relLeft));

      // Rasterize the text (without trailing .sq period) onto an offscreen canvas
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const octx = off.getContext("2d");
      if (!octx) return;

      const textSpan = nameEl.querySelector(".sig-text-sample") as HTMLElement | null;
      const spanRect = textSpan?.getBoundingClientRect();
      const textCenterOffset = spanRect
        ? spanRect.left - nameRect.left + spanRect.width / 2
        : w / 2;

      octx.fillStyle = "#FFFFFF";
      octx.font = `900 ${fontSizePx}px "Satoshi", "Helvetica Neue", Arial, sans-serif`;
      octx.textAlign = "center";
      octx.textBaseline = "alphabetic";
      // Baseline sits at 0.8025 * fontSize (matching .sig-guide--base)
      octx.fillText(BRAND.fullName, textCenterOffset, fontSizePx * 0.8025);

      const sampled = octx.getImageData(0, 0, w, h).data;
      const pts: Array<{ x: number; y: number }> = [];
      const half = hPitch >> 1;

      for (let py = 0; py < h - half; py += hPitch) {
        for (let px = 0; px < w - half; px += hPitch) {
          const alpha = sampled[((py + half) * w + (px + half)) * 4 + 3];
          if (alpha > 110) {
            pts.push({ x: px + padX, y: py + padY });
          }
        }
      }

      count = pts.length;
      homeX = new Float32Array(count);
      homeY = new Float32Array(count);
      scatterX = new Float32Array(count);
      scatterY = new Float32Array(count);
      delayArr = new Float32Array(count);
      xArr = new Float32Array(count);
      yArr = new Float32Array(count);
      vxArr = new Float32Array(count);
      vyArr = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        homeX[i] = pts[i].x;
        homeY[i] = pts[i].y;
        scatterX[i] = Math.random() * canvasW;
        scatterY[i] = Math.random() * canvasH;
        delayArr[i] = Math.random() * 0.4 + (pts[i].x / canvasW) * 0.12;
        xArr[i] = formed ? homeX[i] : scatterX[i];
        yArr[i] = formed ? homeY[i] : scatterY[i];
      }

      const ctx = canvas.getContext("2d");
      if (ctx) {
        imgData = ctx.createImageData(canvasW, canvasH);
        buf32 = new Uint32Array(imgData.data.buffer);
      }

      if (formed) {
        drawStatic();
      } else {
        renderForm(scrollProgress);
      }
    };

    // Wait for Satoshi font before sampling glyphs
    let st: ScrollTrigger | null = null;
    let stGuides: ScrollTrigger | null = null;
    const ctxGsap = gsap.context(() => {
      st = ScrollTrigger.create({
        trigger: lockupEl,
        start: "top 98%",
        end: "top 42%",
        scrub: 0.7,
        onUpdate: (self) => {
          renderForm(self.progress);
        },
      });

      const tlGuides = gsap.timeline({ paused: true });
      tlGuides
        .fromTo(
          ".sig-guide--top, .sig-guide--base",
          { scaleX: 0 },
          { scaleX: 1, duration: 0.9, ease: "expo.out", transformOrigin: "50% 50%" },
          0.1
        )
        .fromTo(
          ".sig-measure",
          { opacity: 0 },
          { opacity: 1, duration: 0.3 },
          0.4
        );

      stGuides = ScrollTrigger.create({
        trigger: lockupEl,
        start: "top 78%",
        onEnter: () => tlGuides.play(),
        onLeaveBack: () => tlGuides.reverse(),
      });
    }, lockupRef);

    document.fonts?.ready.then(() => {
      buildGrid();
      ScrollTrigger.refresh();
    });
    buildGrid();

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = canvas.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      if (!pointerActive) {
        prevPointerX = lx;
        prevPointerY = ly;
      }
      pointerX = lx;
      pointerY = ly;
      pointerActive = true;
      startPhysics();
    };

    const onPointerLeave = () => {
      pointerActive = false;
      velX = 0;
      velY = 0;
    };

    nameEl.addEventListener("pointermove", onPointerMove);
    nameEl.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("resize", buildGrid);

    return () => {
      if (physicsRaf) cancelAnimationFrame(physicsRaf);
      nameEl.removeEventListener("pointermove", onPointerMove);
      nameEl.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", buildGrid);
      st?.kill();
      stGuides?.kill();
      ctxGsap.revert();
    };
  }, []);

  const handleCopyEmail = async () => {
    soundEngine.playTick(720, 0.05);
    try {
      await navigator.clipboard.writeText(BRAND.email);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = BRAND.email;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2600);
  };

  return (
    <section
      id="signature"
      className="relative z-20 bg-[#0C0815] text-[#EDECF1] border-t border-[var(--line)] overflow-hidden"
    >
      {/* Top Giant Marquee (.mq) + Draggable Curved SVG Badge */}
      <div className="relative border-b border-[var(--line)] py-8 md:py-12 overflow-hidden">
        <div className="mq-track">
          {[0, 1].map((dup) => (
            <div
              key={dup}
              className="flex items-center gap-8 pr-8 font-display font-black uppercase text-[clamp(52px,8.6vw,172px)] leading-none tracking-[-0.04em] whitespace-nowrap"
            >
              {CONTACT_MARQUEE_ITEMS.map((item) => (
                <React.Fragment key={`${dup}-${item}`}>
                  <span>{item}</span>
                  <span className="text-[#B4A1FB] text-[0.5em]">✳</span>
                </React.Fragment>
              ))}
            </div>
          ))}
        </div>

        {/* Interactive Draggable Curved Text Badge */}
        <div
          data-cursor-label="DRAG"
          onPointerDown={(e) => {
            draggingBadgeRef.current = true;
            lastXRef.current = e.clientX;
          }}
          onPointerMove={(e) => {
            if (!draggingBadgeRef.current) return;
            const dx = e.clientX - lastXRef.current;
            lastXRef.current = e.clientX;
            setBadgeAngle((a) => a + dx * 0.7);
          }}
          onPointerUp={() => {
            draggingBadgeRef.current = false;
          }}
          onPointerLeave={() => {
            draggingBadgeRef.current = false;
          }}
          className="hidden md:flex absolute right-[var(--m)] top-1/2 -translate-y-1/2 w-28 h-28 items-center justify-center bg-[#0C0815]/90 border border-[#EDECF1]/25 rounded-full select-none cursor-grab active:cursor-grabbing"
          style={{ transform: `translateY(-50%) rotate(${badgeAngle}deg)` }}
        >
          <svg viewBox="0 0 120 120" className="w-full h-full">
            <defs>
              <path
                id="badge-circle"
                d="M 60, 60 m -42, 0 a 42,42 0 1,1 84,0 a 42,42 0 1,1 -84,0"
              />
            </defs>
            <text
              fill="#EDECF1"
              fontSize="8.3"
              fontFamily="var(--f-mono)"
              letterSpacing="1.4"
            >
              <textPath href="#badge-circle">
                LET’S WORK ✦ AVAILABLE FOR WORK ✦ LIVE ✦
              </textPath>
            </text>
          </svg>
          <span className="absolute w-2.5 h-2.5 bg-[#B4A1FB]" />
        </div>
      </div>

      {/* Contact Block (#contact) */}
      <div id="contact" className="px-[var(--m)] pt-20 md:pt-28 pb-16">
        <div className="eyebrow mb-8">
          <span className="eyebrow-box">08</span>
          <span>CONTACT</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end mb-14">
          <div className="md:col-span-8">
            <h2 className="cta-title">
              LET&apos;S BUILD
              <br />
              TOGETHER<span className="sq" />
            </h2>
          </div>

          <div className="md:col-span-4">
            <p className="text-[var(--fg-2)] text-[length:var(--t-body)] leading-[1.5] m-0 max-w-[38ch]">
              Every great project starts with a conversation. Let&apos;s connect,
              explore ideas, and turn possibilities into something extraordinary.
            </p>
          </div>
        </div>

        {/* Availability Indicator */}
        <div className="flex flex-wrap items-center gap-3 mono mb-10">
          <span className="w-2 h-2 bg-[#B4A1FB] blink-dot" />
          <span className="text-[#A4A2A9]">AVAILABLE FOR</span>
          <span className="px-2.5 py-1 border border-[#B4A1FB]/50 text-[#EDECF1]">
            {CONTACT_ROLES[roleIdx]}
          </span>
        </div>

        {/* Email Copy CTA */}
        <div className="mail relative inline-block mb-16">
          <button
            type="button"
            onClick={handleCopyEmail}
            data-cursor-box="true"
            data-cursor-label={copied ? "COPIED!" : "COPY EMAIL"}
            className={`mail-btn relative px-3 py-2 md:px-5 md:py-3 font-display font-black text-[5vw] md:text-[clamp(24px,4.5vw,92px)] leading-[0.95] tracking-[-0.035em] transition-colors duration-300 ${
              copied
                ? "is-copied bg-[#B4A1FB] text-[#0B0911]"
                : "text-[#EDECF1] hover:text-[#B4A1FB]"
            }`}
          >
            <span className="absolute -top-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
            <span className="absolute -top-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
            <span className="absolute -bottom-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
            <span className="absolute -bottom-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />

            <span className="absolute -top-6 left-0 px-2 py-0.5 bg-[#EDECF1] text-[#0B0911] font-mono text-[10px] tracking-[0.08em] uppercase">
              Text / Email — click to copy
            </span>

            {BRAND.email}
          </button>

          {copied && (
            <span className="copied-stamp absolute -top-4 -right-6 px-3 py-1 bg-[#EDECF1] text-[#0B0911] font-mono text-xs font-bold tracking-[0.12em] border border-[#0B0911] pointer-events-none">
              COPIED
            </span>
          )}
        </div>

        {/* 5-column Social Links */}
        <div className="socials grid grid-cols-1 md:grid-cols-5 border-t border-b border-[var(--line)]">
          {BRAND.socials.map((soc, idx) => (
            <a
              key={soc.key}
              href={soc.href}
              target={soc.external ? "_blank" : undefined}
              rel={soc.external ? "noreferrer" : undefined}
              className={`flex items-center justify-between py-5 px-2 md:px-5 font-mono text-[length:var(--t-label)] text-[#EDECF1] hover:bg-[#EDECF1] hover:text-[#0B0911] transition-colors ${
                idx > 0 ? "border-t md:border-t-0 md:border-l border-[var(--line)]" : ""
              }`}
            >
              <span className="flex items-center gap-3">
                <span className="text-[#B4A1FB]">{soc.key}</span>
                <span>{soc.label}</span>
              </span>
              <span>↗</span>
            </a>
          ))}
        </div>
      </div>

      {/* Signature Lockup (.sig-lockup) — Exact reference dot-matrix particle animation */}
      <div className="px-[var(--m)] pt-12 pb-16">
        <div
          ref={lockupRef}
          className="sig-lockup relative grid justify-items-center text-center [--sig-fs:clamp(36px,11.2vw,260px)] md:[--sig-fs:clamp(54px,12.4vw,260px)]"
        >
          {/* Dashed Cap & Baseline Guides */}
          <div
            className="sig-guide sig-guide--top pointer-events-none absolute border-t border-dashed border-[#EDECF1]/25"
            style={{
              left: "calc(-1 * var(--m))",
              right: "calc(-1 * var(--m))",
              top: "calc(var(--sig-fs) / 16)",
            }}
            aria-hidden="true"
          />
          <div
            className="sig-guide sig-guide--base pointer-events-none absolute border-t border-dashed border-[#EDECF1]/25"
            style={{
              left: "calc(-1 * var(--m))",
              right: "calc(-1 * var(--m))",
              top: "calc(var(--sig-fs) * 0.8025)",
            }}
            aria-hidden="true"
          />

          {/* Left Cap-Height Bracket (Desktop) */}
          <div
            ref={measureRef}
            className="sig-measure hidden md:flex items-center absolute pointer-events-none"
            style={{
              top: "calc(var(--sig-fs) / 16)",
              height: `${measureHeight}px`,
              left: `${measureLeft}px`,
            }}
            aria-hidden="true"
          >
            <i className="relative block w-[9px] h-full border-t border-b border-[#EDECF1]/70">
              <span className="absolute left-[4px] top-0 bottom-0 w-px bg-[#EDECF1]/70" />
            </i>
            <b className="ml-2 px-1 py-px bg-[#EDECF1] text-[#0B0911] font-mono text-[10px] font-semibold leading-tight">
              {measureHeight}
            </b>
          </div>

          {/* Interactive Particle Canvas + Trailing Lavender Square Period */}
          <div
            ref={sigNameRef}
            className="sig-name relative inline-flex items-baseline font-display font-black uppercase select-none cursor-crosshair"
            style={{
              fontSize: "var(--sig-fs)",
              lineHeight: 0.84,
              letterSpacing: "-0.045em",
              whiteSpace: "nowrap",
              padding: "0 0.02em",
            }}
            aria-label={BRAND.fullName}
          >
            <span className="sig-text-sample invisible" aria-hidden="true">
              {BRAND.fullName}
            </span>
            <span
              className="inline-block w-[0.13em] h-[0.13em] bg-[#B4A1FB] ml-[0.04em] align-baseline relative z-10"
              aria-hidden="true"
            />
            <canvas
              ref={dotCanvasRef}
              className="pt-canvas absolute pointer-events-none"
            />
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-2 mt-6 mono text-[10.5px] text-[#A4A2A9]">
          <span>WORDPRESS &amp; SHOPIFY FULL-STACK DEVELOPER</span>
          <span>SURAT, GUJARAT × CLEAN CODE &amp; COMMERCE</span>
        </div>
      </div>

      {/* Bottom Footer Bar (.foot) */}
      <footer className="foot px-[var(--m)] py-4 pb-[calc(var(--frame)+84px)] border-t border-[var(--line)]">
        <div className="grid grid-cols-2 md:grid-cols-3 items-center gap-y-3 font-mono text-[length:var(--t-label)] text-[#A4A2A9]">
          <div className="col-span-2 md:col-span-1 text-[#EDECF1]/80">
            {BRAND.copyright}
          </div>

          <div className="md:text-center tabular-nums">
            {BRAND.cityCode} {amsTime}
          </div>

          <div className="text-right">
            <button
              type="button"
              onClick={() => {
                soundEngine.playTick(640, 0.04);
                onBackToTop();
              }}
              className="swap-trigger inline-flex items-center gap-1.5 text-[#EDECF1] hover:text-[#B4A1FB] transition-colors"
            >
              <SwapText text="BACK TO TOP ↑" />
            </button>
          </div>
        </div>
      </footer>
    </section>
  );
});
