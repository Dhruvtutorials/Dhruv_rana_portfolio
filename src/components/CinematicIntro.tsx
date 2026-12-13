"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { BRAND, CHAPTERS } from "@/data/portfolio";
import { soundEngine } from "@/lib/sound";

interface CinematicIntroProps {
  visible: boolean;
  soundOn: boolean;
  onToggleSound: () => void;
  onComplete: () => void;
  onProgress: (progress: number, chapterIndex: number) => void;
}

const FILM_BEATS = [
  { chapter: "HELLO", headline: "HELLO.", sub: "01 / 08 — HELLO", accent: "FRAME 001" },
  { chapter: "IDENTITY", headline: BRAND.fullName, sub: "02 / 08 — IDENTITY", accent: "WEB & AI STUDIO" },
  { chapter: "DISCIPLINE", headline: "WEB & AI", sub: "03 / 08 — DISCIPLINE", accent: "HUMAN TASTE × CODE" },
  { chapter: "SELECTED WORK", headline: "29+ SITES", sub: "04 / 08 — SELECTED WORK", accent: "LIVE CLIENT LAUNCHES" },
  { chapter: "MANIFESTO", headline: "TASTE DOESN’T.", sub: "05 / 08 — MANIFESTO", accent: "TOOLS CHANGE" },
  { chapter: "SERVICES", headline: "WHAT I DO.", sub: "06 / 08 — SERVICES", accent: "WEB / E-COM / BRAND" },
  { chapter: "ABOUT", headline: "I MAKE IT GOOD.", sub: "07 / 08 — ABOUT", accent: "NEXT GEN CREATIVE" },
  { chapter: "SIGNATURE", headline: `${BRAND.initials}.`, sub: "08 / 08 — SIGNATURE", accent: "00:00:18:00" },
];

export function CinematicIntro({
  visible,
  soundOn,
  onToggleSound,
  onComplete,
  onProgress,
}: CinematicIntroProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const [beatIndex, setBeatIndex] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setExiting(false);
    setBeatIndex(0);

    const durationMs = 11500; // brisk, punchy cinematic cut across all 8 chapters
    const start = performance.now();
    let lastBeat = -1;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start);
      const rawP = elapsed / durationMs;
      const p = Number.isFinite(rawP) ? Math.max(0, Math.min(1, rawP)) : 0;
      const bIdx = Math.max(
        0,
        Math.min(FILM_BEATS.length - 1, Math.floor(p * FILM_BEATS.length))
      );

      if (bIdx !== lastBeat) {
        lastBeat = bIdx;
        setBeatIndex(bIdx);
        soundEngine.ui("tick", 0.5, 0.9 + bIdx * 0.06, true);
      }
      onProgress(p, Math.min(CHAPTERS.length - 1, bIdx));

      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        triggerReveal();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const triggerReveal = () => {
    if (exiting) return;
    setExiting(true);
    soundEngine.ui("open", 0.5, 0.9);

    const containerEl = containerRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!containerEl || reduced) {
      onComplete();
      return;
    }

    const W = window.innerWidth;
    const H = window.innerHeight;
    const V = Math.min(W, H);
    const baseSize = Math.max(26, Math.min(64, V * 0.07));
    const supportsPath =
      typeof CSS !== "undefined" &&
      CSS.supports("clip-path", "path(evenodd, 'M0 0H1V1H0Z')");

    const iris = document.createElement("div");
    iris.className = "intro-reveal";
    iris.setAttribute("aria-hidden", "true");
    iris.innerHTML =
      '<span class="absolute -top-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]"></span>' +
      '<span class="absolute -top-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]"></span>' +
      '<span class="absolute -bottom-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]"></span>' +
      '<span class="absolute -bottom-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]"></span>' +
      '<span class="intro-reveal-dims"><b>0</b> &times; <b>0</b></span>';
    document.body.appendChild(iris);

    const dimNodes = iris.querySelectorAll("b");
    const dimsEl = iris.querySelector(".intro-reveal-dims") as HTMLElement | null;
    const box = { w: 0, h: 0 };

    const syncIris = () => {
      const x = (W - box.w) / 2;
      const y = (H - box.h) / 2;
      iris.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      iris.style.width = `${box.w.toFixed(1)}px`;
      iris.style.height = `${box.h.toFixed(1)}px`;
      if (dimNodes[0]) dimNodes[0].textContent = String(Math.round(box.w));
      if (dimNodes[1]) dimNodes[1].textContent = String(Math.round(box.h));
      if (supportsPath) {
        containerEl.style.clipPath = `path(evenodd, 'M0 0H${W}V${H}H0Z M${x.toFixed(1)} ${y.toFixed(
          1
        )}H${(x + box.w).toFixed(1)}V${(y + box.h).toFixed(1)}H${x.toFixed(1)}Z')`;
      }
    };

    syncIris();

    const tl = gsap.timeline({
      onComplete: () => {
        iris.remove();
        containerEl.style.clipPath = "";
        onComplete();
      },
    });

    tl.to(box, {
      w: (baseSize * W) / V,
      h: (baseSize * H) / V,
      duration: 0.2,
      ease: "back.out(2.4)",
      onUpdate: syncIris,
    })
      .to(
        box,
        {
          w: W + 4,
          h: H + 4,
          duration: 0.85,
          ease: "expo.inOut",
          onUpdate: syncIris,
        },
        0.32
      )
      .to(dimsEl, { autoAlpha: 0, duration: 0.18, ease: "power1.out" }, 0.62)
      .to(iris, { opacity: 0, duration: 0.25, ease: "power1.out" }, 0.95);

    if (!supportsPath) {
      tl.to(containerEl, { opacity: 0, duration: 0.75, ease: "power2.inOut" }, 0.32);
    }
  };

  if (!visible) return null;

  const beat = FILM_BEATS[beatIndex] ?? FILM_BEATS[0];

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[45] bg-[#070709] text-[#EDECF1] flex flex-col items-center justify-center overflow-hidden select-none"
      aria-label="Cinematic Brand Film Intro"
    >
      {/* Subtle 3D radial violet vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 48%, rgba(180, 161, 251, 0.11) 0%, rgba(20, 12, 35, 0.42) 45%, rgba(7, 7, 9, 0.96) 100%)",
        }}
      />

      {/* Figma Crosshair Guides */}
      <div className="intro-guides absolute inset-0 pointer-events-none">
        <div className="absolute left-0 right-0 top-1/2 h-px bg-[#EDECF1]/10" />
        <div className="absolute top-0 bottom-0 left-1/2 w-px bg-[#EDECF1]/10" />
      </div>

      {/* Top-center Film UI controls */}
      <div className="intro-film-ui fixed top-[calc(var(--frame)+14px)] left-1/2 -translate-x-1/2 z-[60] flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSound}
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#0A0712]/90 border border-[#EDECF1]/35 text-[#EDECF1] font-mono text-[11px] uppercase tracking-[0.1em] hover:border-[#B4A1FB] transition-colors"
        >
          <span className="hs-bars" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>{soundOn ? "SOUND ON" : "SOUND OFF"}</span>
        </button>

        <button
          type="button"
          onClick={triggerReveal}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#0A0712]/90 border border-[#EDECF1]/35 text-[#EDECF1] font-mono text-[11px] uppercase tracking-[0.1em] hover:bg-[#EDECF1] hover:text-[#0B0911] transition-colors"
        >
          <span>SKIP INTRO →</span>
        </button>
      </div>

      {/* Kinetic Typography Cut Layer */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center px-6">
        <div className="mono text-[#B4A1FB] mb-5 tracking-[0.16em]">
          {beat.accent}
        </div>

        {/* Central Figma Selection Box + Kinetic Headline */}
        <div className="relative inline-flex items-center justify-center px-8 py-6">
          <div
            ref={revealRef}
            className="intro-box absolute inset-0 border border-[#B4A1FB] pointer-events-none flex items-center justify-center"
            style={{ minWidth: 184, minHeight: 120 }}
          >
            {/* Corner Handles */}
            <span className="absolute -top-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
            <span className="absolute -top-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
            <span className="absolute -bottom-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
            <span className="absolute -bottom-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />

            {/* Top-left Figma Layer Tag */}
            <span className="absolute -top-6 left-0 px-2 py-0.5 bg-[#B4A1FB] text-[#0B0911] font-mono text-[10px] tracking-[0.06em] whitespace-nowrap">
              Text / Hero — Satoshi Black
            </span>

            {/* Bottom Dimension Badge */}
            <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-[#B4A1FB] text-[#0B0911] font-mono text-[10px] tracking-[0.08em] whitespace-nowrap">
              {exiting ? "W 1440 × H 900" : "W 104 × H 120"}
            </span>
          </div>

          <h1
            key={beat.headline}
            className="font-display font-black uppercase text-[clamp(44px,9vw,150px)] leading-[0.86] tracking-[-0.04em] text-[#EDECF1] transition-all duration-150"
          >
            {beat.headline}
            <span className="inline-block w-[0.06em] h-[0.85em] bg-[#B4A1FB] ml-2 align-middle blink-dot" />
          </h1>
        </div>

        {/* Chapter Pill */}
        <div className="mt-10 mono text-[#A4A2A9]">{beat.sub}</div>
      </div>

      {/* Bottom 8-Chapter Timeline Strip */}
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-10 hidden md:flex items-center gap-2">
        {FILM_BEATS.map((b, idx) => (
          <div
            key={b.chapter}
            className={`px-2 py-1 font-mono text-[10px] border transition-colors ${
              idx === beatIndex
                ? "border-[#B4A1FB] text-[#0B0911] bg-[#B4A1FB]"
                : idx < beatIndex
                ? "border-[#EDECF1]/35 text-[#EDECF1]"
                : "border-[#EDECF1]/15 text-[#A4A2A9]/60"
            }`}
          >
            0{idx + 1}
          </div>
        ))}
      </div>
    </div>
  );
}
