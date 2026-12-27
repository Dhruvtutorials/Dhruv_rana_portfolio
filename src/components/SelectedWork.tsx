"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ALL_WORK_PROJECTS,
  PROJECTS,
  ProjectItem,
  WorkCategory,
} from "@/data/portfolio";
import { SwapText } from "./SwapText";
import { soundEngine } from "@/lib/sound";

gsap.registerPlugin(ScrollTrigger);

interface SelectedWorkProps {
  onOpenProject: (project: ProjectItem) => void;
}

const CATEGORIES: Array<"ALL" | WorkCategory> = [
  "ALL",
  "CORPORATE & B2B",
  "FASHION & LIFESTYLE",
  "CREATIVE & EVENTS",
  "HEALTH & WELLNESS",
  "TECH & SERVICES",
];

function wrapAngle(a: number): number {
  let res = a % (Math.PI * 2);
  if (res > Math.PI) res -= Math.PI * 2;
  if (res < -Math.PI) res += Math.PI * 2;
  return res;
}

/**
 * 3D Concave Cylindrical Rotating Carousel (matching reference FIG. 01 — Vetsocial)
 * - Continuous rAF physics loop with center-easing cruise speed
 * - Mirror floor reflection (-webkit-box-reflect) + lavender radial floor glow
 * - Pointer parallax tilt, individual card hover snap/pop, and drag-to-spin momentum
 */
function ProjectCarousel3D({
  project,
  onSuppressClick,
}: {
  project: ProjectItem;
  onSuppressClick: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shadeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sheenRefs = useRef<(HTMLDivElement | null)[]>([]);

  const slides = useMemo(() => {
    const startIdx = Math.max(
      0,
      ALL_WORK_PROJECTS.findIndex((p) => p.id === project.id)
    );
    const count = 15;
    return Array.from({ length: count }, (_, i) => {
      return ALL_WORK_PROJECTS[(startIdx + i) % ALL_WORK_PROJECTS.length];
    });
  }, [project.id]);

  const [centeredIdx, setCenteredIdx] = useState(0);
  const [dragging, setDragging] = useState(false);

  const angleRef = useRef(0);
  const velRef = useRef(0);
  const hoverCardRef = useRef(-1);
  const popRefs = useRef<number[]>(slides.map(() => 0));
  const dwellUntilRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const sizeRef = useRef({ w: 680, h: 440 });
  const visibleRef = useRef(true);
  const dragStateRef = useRef({
    active: false,
    startX: 0,
    lastX: 0,
    lastT: 0,
    moved: false,
    lastVel: 0,
  });

  // Track size & visibility so physics stay accurate and pause offscreen
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        sizeRef.current = { w: rect.width, h: rect.height };
        const cardH = Math.max(175, Math.min(310, rect.height * 0.62));
        const cardW = cardH * 0.62;
        const wStr = `${cardW.toFixed(1)}px`;
        const hStr = `${cardH.toFixed(1)}px`;
        const mlStr = `${(-cardW / 2).toFixed(1)}px`;
        const mtStr = `${(-cardH * 0.56).toFixed(1)}px`;
        for (const cardEl of cardRefs.current) {
          if (!cardEl) continue;
          cardEl.style.width = wStr;
          cardEl.style.height = hStr;
          cardEl.style.marginLeft = mlStr;
          cardEl.style.marginTop = mtStr;
        }
      }
    };
    updateSize();

    const ro = new ResizeObserver(updateSize);
    ro.observe(el);

    const io = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(el);

    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  // Main 60fps cylindrical physics & 3D projection loop
  useEffect(() => {
    const total = slides.length;
    const step = (Math.PI * 2) / total;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lastTime = performance.now();
    let rafId = 0;
    let lastReportedIdx = -1;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!visibleRef.current) {
        lastTime = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const { w, h } = sizeRef.current;
      const cardH = Math.max(175, Math.min(310, h * 0.62));
      const cardW = cardH * 0.62;
      const radius = Math.max(w * 0.7, cardH * 0.5625 * 3.2);
      const perspective = Math.round(radius * 1.15);

      if (rootRef.current) {
        rootRef.current.style.perspective = `${perspective}px`;
        rootRef.current.style.perspectiveOrigin = `50% ${Math.round(h * 0.49)}px`;
      }

      // Pointer parallax tilt on stage
      pointerRef.current.sx += (pointerRef.current.x - pointerRef.current.sx) * 0.08;
      pointerRef.current.sy += (pointerRef.current.y - pointerRef.current.sy) * 0.08;
      if (stageRef.current) {
        const tiltY = pointerRef.current.sx * 7;
        const tiltX = -pointerRef.current.sy * 5;
        stageRef.current.style.transform = `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(
          2
        )}deg)`;
      }

      // Physics update (when not actively dragging)
      if (!dragStateRef.current.active) {
        const hIdx = hoverCardRef.current;
        if (hIdx >= 0) {
          // Spring lock onto hovered card
          const targetAngle = angleRef.current + wrapAngle(hIdx * step - angleRef.current);
          velRef.current += (34 * (targetAngle - angleRef.current) - 9.5 * velRef.current) * dt;
          angleRef.current += velRef.current * dt;
        } else if (now < dwellUntilRef.current) {
          // Spring settle to nearest slot after drag release
          const nearest = Math.round(angleRef.current / step) * step;
          velRef.current += (28 * (nearest - angleRef.current) - 8.5 * velRef.current) * dt;
          angleRef.current += velRef.current * dt;
        } else if (!reducedMotion) {
          // Continuous auto-rotation easing gently through center
          const nearestDelta = wrapAngle(
            Math.round(angleRef.current / step) * step - angleRef.current
          );
          const easeWave = 0.2 + 0.8 * Math.pow(Math.sin((Math.PI * nearestDelta) / step), 2);
          const targetVel = 0.3 * step * easeWave;
          velRef.current += (targetVel - velRef.current) * Math.min(1, dt * 4.5);
          angleRef.current += velRef.current * dt;
        }
      }

      // Find nearest centered slide index for bottom-left badge
      const normAngle = ((angleRef.current % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const nearestIdx = Math.round(normAngle / step) % total;
      if (nearestIdx !== lastReportedIdx) {
        if (lastReportedIdx >= 0 && Math.abs(velRef.current) > 0.35) {
          soundEngine.ui("tick", 0.5, 0.85 + Math.min(0.8, Math.abs(velRef.current) / 3));
        }
        lastReportedIdx = nearestIdx;
        setCenteredIdx(nearestIdx);
      }

      // Position & shade each card on the concave cylinder
      for (let i = 0; i < total; i++) {
        const cardEl = cardRefs.current[i];
        if (!cardEl) continue;

        const g = wrapAngle(i * step - angleRef.current);
        const absG = Math.abs(g);

        if (absG > 1.32) {
          cardEl.style.visibility = "hidden";
          cardEl.style.opacity = "0";
          cardEl.style.pointerEvents = "none";
          continue;
        }

        const isHovered = hoverCardRef.current === i;
        const targetPop = isHovered ? cardH * 0.095 : 0;
        popRefs.current[i] += (targetPop - popRefs.current[i]) * 0.16;
        const popZ = popRefs.current[i];

        const x = Math.sin(g) * radius;
        const z = (1 - Math.cos(g)) * radius + popZ;

        cardEl.style.visibility = "visible";
        cardEl.style.transform = `translate3d(${x.toFixed(1)}px, 0px, ${z.toFixed(
          1
        )}px) rotateY(${(-g).toFixed(4)}rad)`;
        cardEl.style.zIndex = String(Math.round(50 - absG * 18 + (isHovered ? 16 : 0)));
        cardEl.style.pointerEvents = "auto";

        const neighborDim = hoverCardRef.current >= 0 && !isHovered ? 0.65 : 1;
        const edgeAlpha = Math.max(0, 1 - Math.max(0, absG - 0.92) / 0.4);
        cardEl.style.opacity = (edgeAlpha * neighborDim).toFixed(3);

        const shadeEl = shadeRefs.current[i];
        if (shadeEl) {
          const shadeOp = isHovered ? 0.05 : Math.min(0.75, absG * 0.58);
          shadeEl.style.opacity = shadeOp.toFixed(3);
        }

        const sheenEl = sheenRefs.current[i];
        if (sheenEl) {
          sheenEl.style.transform = `translateX(${(-g * 55).toFixed(1)}%) skewX(-18deg)`;
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [slides]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      lastX: e.clientX,
      lastT: performance.now(),
      moved: false,
      lastVel: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current.x = (e.clientX - rect.left) / rect.width - 0.5;
    pointerRef.current.y = (e.clientY - rect.top) / rect.height - 0.5;

    const ds = dragStateRef.current;
    if (!ds.active) return;

    const dxTotal = e.clientX - ds.startX;
    if (Math.abs(dxTotal) > 5) {
      if (!ds.moved) {
        ds.moved = true;
        setDragging(true);
      }
    }

    if (ds.moved) {
      const now = performance.now();
      const dt = Math.max(0.008, (now - ds.lastT) / 1000);
      const dx = e.clientX - ds.lastX;
      const { w, h } = sizeRef.current;
      const cardH = Math.max(175, Math.min(310, h * 0.62));
      const radius = Math.max(w * 0.7, cardH * 0.5625 * 3.2);
      const dAngle = -dx / radius;

      angleRef.current += dAngle;
      ds.lastVel = Math.max(-3.2, Math.min(3.2, dAngle / dt));
      ds.lastX = e.clientX;
      ds.lastT = now;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds.active) return;
    ds.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }

    if (ds.moved) {
      velRef.current = ds.lastVel;
      dwellUntilRef.current = performance.now() + 1600;
      onSuppressClick();
      setDragging(false);
    }
  };

  const handlePointerLeave = () => {
    hoverCardRef.current = -1;
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
  };

  const currentSlide = slides[centeredIdx] ?? project;

  return (
    <div
      ref={rootRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      className={`cc relative w-full h-full bg-[#090612] overflow-hidden select-none ${
        dragging ? "cursor-grabbing" : "cursor-grab"
      }`}
    >
      {/* Top night-violet ambient stage glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 75% 58% at 50% 34%, rgba(56, 31, 108, 0.48) 0%, rgba(16, 10, 29, 0.92) 60%, #07050D 100%)",
        }}
      />

      {/* Lavender floor glow under reflected cards */}
      <div
        className="absolute inset-x-0 bottom-0 h-[34%] pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 65% 55% at 50% 35%, rgba(180, 161, 251, 0.14) 0%, transparent 72%)",
        }}
      />

      {/* 3D Cylindrical Stage */}
      <div
        ref={stageRef}
        className="cc-stage absolute left-1/2 top-[48%] w-0 h-0"
        style={{ transformStyle: "preserve-3d" }}
      >
        {slides.map((slide, idx) => (
          <div
            key={`${slide.id}-${idx}`}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            onPointerEnter={() => {
              hoverCardRef.current = idx;
            }}
            onPointerLeave={() => {
              if (hoverCardRef.current === idx) hoverCardRef.current = -1;
            }}
            className="cc-p absolute left-0 top-0"
            style={{
              backfaceVisibility: "hidden",
              transformStyle: "preserve-3d",
            }}
          >
            <div
              className="cc-f relative w-full h-full rounded-[12px] overflow-hidden bg-[#110D1D]"
              style={{
                boxShadow: "0 0 0 1px rgba(237, 236, 241, 0.16), 0 24px 48px rgba(0, 0, 0, 0.5)",
              }}
            >
              <img
                src={slide.image}
                alt={slide.title}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="w-full h-full object-cover object-top pointer-events-none"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090612]/90 via-transparent to-[#090612]/30 pointer-events-none" />

              {/* Specular diagonal sheen */}
              <div
                ref={(el) => {
                  sheenRefs.current[idx] = el;
                }}
                className="absolute inset-y-0 -left-1/2 w-[70%] pointer-events-none opacity-20"
                style={{
                  background:
                    "linear-gradient(90deg, transparent, rgba(237, 236, 241, 0.35), transparent)",
                }}
              />

              {/* Angle vignette shade */}
              <div
                ref={(el) => {
                  shadeRefs.current[idx] = el;
                }}
                className="absolute inset-0 bg-[#07050D] pointer-events-none"
              />

              <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between font-mono text-[8.5px] text-[#EDECF1]/85 pointer-events-none">
                <span className="px-1.5 py-0.5 bg-[#0C0815]/80 border border-[#EDECF1]/20">
                  {slide.num}
                </span>
                <span className="px-1.5 py-0.5 bg-[#0C0815]/80 text-[#B4A1FB]">
                  {slide.category.split(" ")[0]}
                </span>
              </div>

              <div className="absolute bottom-3 left-3 right-3 pointer-events-none">
                <div className="font-display font-black uppercase text-[12px] md:text-[15px] leading-[0.95] text-[#EDECF1] truncate">
                  {slide.title}
                </div>
                <div className="font-mono text-[8.5px] text-[#A4A2A9] truncate mt-0.5">
                  {slide.domain}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Left/Right soft edge vignette */}
      <div
        className="absolute inset-0 pointer-events-none z-10"
        style={{
          background:
            "linear-gradient(to right, #0C0815 0%, transparent 14%, transparent 86%, #0C0815 100%)",
        }}
      />

      {/* Bottom-left live reel pill */}
      <div className="absolute bottom-3.5 left-3.5 z-20 px-2.5 py-1 bg-[#08060D]/80 border border-[#EDECF1]/18 font-mono text-[10px] text-[#EDECF1] pointer-events-none">
        {currentSlide.title} / {String(centeredIdx + 1).padStart(2, "0")} of{" "}
        {String(slides.length).padStart(2, "0")}
      </div>
    </div>
  );
}

/**
 * 3D Oscillating Browser Window Rig (matching reference FIG. 03 — Fabio Capri)
 */
function ProjectBrowser3D({ project }: { project: ProjectItem }) {
  const rigRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rigRef.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { rotateY: -15, rotateX: 8 },
        {
          rotateY: -6,
          rotateX: 10,
          duration: 6.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        }
      );
    });
    return () => ctx.revert();
  }, []);

  return (
    <div
      className="relative w-full h-full bg-[#090612] flex items-center justify-center overflow-hidden p-6 md:p-10"
      style={{ perspective: "1200px" }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 55% 45%, rgba(180, 161, 251, 0.18) 0%, #090612 68%)",
        }}
      />

      <div
        ref={rigRef}
        className="relative z-10 w-[88%] max-w-[660px] rounded-[10px] overflow-hidden border border-[#EDECF1]/25 bg-[#120D1E] shadow-[0_32px_70px_rgba(0,0,0,0.7)]"
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Browser Chrome Header */}
        <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#171126] border-b border-[#EDECF1]/15">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#EDECF1]/30" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#EDECF1]/20" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#B4A1FB]/60" />
          </div>
          <div className="px-3 py-0.5 rounded bg-[#0C0815]/80 font-mono text-[9.5px] text-[#A4A2A9] truncate max-w-[60%]">
            {project.domain}
          </div>
          <div className="font-mono text-[9px] text-[#B4A1FB]">LIVE</div>
        </div>

        <div className="aspect-[16/10] w-full overflow-hidden bg-[#0C0815]">
          <img
            src={project.image}
            alt={project.title}
            className="w-full h-full object-cover object-top"
          />
        </div>
      </div>

      <div className="absolute bottom-3.5 left-3.5 z-20 px-2.5 py-1 bg-[#08060D]/80 border border-[#EDECF1]/18 font-mono text-[10px] text-[#EDECF1]">
        {project.domain} / Live Website
      </div>
    </div>
  );
}

/**
 * 3D Oscillating Multi-Screen Rig (matching reference FIG. 04 — Explore)
 */
function ProjectPhones3D({ project }: { project: ProjectItem }) {
  const rigRef = useRef<HTMLDivElement>(null);
  const neighbors = useMemo(() => {
    const idx = Math.max(0, ALL_WORK_PROJECTS.findIndex((p) => p.id === project.id));
    return [
      ALL_WORK_PROJECTS[(idx + 1) % ALL_WORK_PROJECTS.length],
      project,
      ALL_WORK_PROJECTS[(idx + 2) % ALL_WORK_PROJECTS.length],
    ];
  }, [project]);

  useEffect(() => {
    const el = rigRef.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { rotateY: -12, rotateX: 6 },
        {
          rotateY: 12,
          rotateX: 5,
          duration: 4.4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        }
      );
    });
    return () => ctx.revert();
  }, []);

  return (
    <div
      className="relative w-full h-full bg-[#090612] flex items-center justify-center overflow-hidden"
      style={{ perspective: "1100px" }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(180, 161, 251, 0.2) 0%, #090612 70%)",
        }}
      />

      <div
        ref={rigRef}
        className="relative z-10 flex items-center justify-center w-full h-[78%]"
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Left angled screen */}
        <div
          className="hidden sm:block w-[27%] aspect-[9/16] rounded-[16px] overflow-hidden border border-[#EDECF1]/25 bg-[#120D1E] shadow-2xl"
          style={{
            transform: "translateX(-18%) translateZ(-70px) rotateY(24deg)",
          }}
        >
          <img
            src={neighbors[0].image}
            alt={neighbors[0].title}
            className="w-full h-full object-cover object-top"
          />
        </div>

        {/* Center hero screen */}
        <div
          className="w-[46%] sm:w-[31%] aspect-[9/16] rounded-[18px] overflow-hidden border border-[#EDECF1]/45 bg-[#120D1E] shadow-[0_28px_60px_rgba(0,0,0,0.75)]"
          style={{
            transform: "translateZ(30px)",
          }}
        >
          <img
            src={neighbors[1].image}
            alt={neighbors[1].title}
            className="w-full h-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090612]/80 via-transparent to-transparent" />
        </div>

        {/* Right angled screen */}
        <div
          className="hidden sm:block w-[27%] aspect-[9/16] rounded-[16px] overflow-hidden border border-[#EDECF1]/25 bg-[#120D1E] shadow-2xl"
          style={{
            transform: "translateX(18%) translateZ(-70px) rotateY(-24deg)",
          }}
        >
          <img
            src={neighbors[2].image}
            alt={neighbors[2].title}
            className="w-full h-full object-cover object-top"
          />
        </div>

        {/* Floating metric popup card */}
        <div
          className="hidden md:flex flex-col gap-0.5 px-3 py-2 bg-[#140C23]/95 border border-[#B4A1FB]/60 shadow-xl"
          style={{
            position: "absolute",
            right: "14%",
            top: "18%",
            transform: "translateZ(95px)",
          }}
        >
          <span className="font-mono text-[8.5px] text-[#B4A1FB] uppercase">
            {project.metrics[0]?.label ?? "STATUS"}
          </span>
          <span className="font-display font-black text-sm text-[#EDECF1]">
            {project.metrics[0]?.value ?? "LIVE"}
          </span>
        </div>
      </div>

      <div className="absolute bottom-3.5 left-3.5 z-20 px-2.5 py-1 bg-[#08060D]/80 border border-[#EDECF1]/18 font-mono text-[10px] text-[#EDECF1]">
        {project.title} / Multi-Screen System
      </div>
    </div>
  );
}

/**
 * Kinetic Single Showcase for Editorial / Brand / Film Cards
 */
function ProjectSingleVisual({ project }: { project: ProjectItem }) {
  return (
    <div className="relative w-full h-full bg-[#090711] overflow-hidden">
      <img
        src={project.image}
        alt={`${project.title} — ${project.type}`}
        className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0C0815]/85 via-[#0C0815]/10 to-[#0C0815]/30 pointer-events-none" />
      <div className="absolute bottom-3.5 left-3.5 z-20 px-2.5 py-1 bg-[#08060D]/80 border border-[#EDECF1]/18 font-mono text-[10px] text-[#EDECF1]">
        {project.domain} / {project.tag}
      </div>
    </div>
  );
}

/**
 * Individual Selected Work Card Wrapper with live Figma Frame, Corner Handles & Dimensions Badge
 */
function WorkShowcaseCard({
  project,
  idx,
  onOpenProject,
}: {
  project: ProjectItem;
  idx: number;
  onOpenProject: (project: ProjectItem) => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ w: 558, h: 440 });
  const suppressClickUntilRef = useRef(0);
  const isEven = idx % 2 === 1;

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setDims({ w: Math.round(r.width), h: Math.round(r.height) });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleFrameMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width - 0.5;
    const ry = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(el, {
      rotateY: rx * 6,
      rotateX: -ry * 5,
      transformPerspective: 1400,
      duration: 0.65,
      ease: "power3.out",
      overwrite: "auto",
    });
  };

  const handleFrameLeave = () => {
    const el = frameRef.current;
    if (!el) return;
    gsap.to(el, {
      rotateY: 0,
      rotateX: 0,
      transformPerspective: 1400,
      duration: 0.75,
      ease: "power3.out",
      overwrite: "auto",
    });
  };

  const handleOpen = () => {
    if (performance.now() < suppressClickUntilRef.current) return;
    soundEngine.playTick(620, 0.04);
    onOpenProject(project);
  };

  const renderMedia = () => {
    if (idx === 0 || project.mediaKind === "carousel") {
      return (
        <ProjectCarousel3D
          project={project}
          onSuppressClick={() => {
            suppressClickUntilRef.current = performance.now() + 250;
          }}
        />
      );
    }
    if (idx === 2 || project.mediaKind === "sola") {
      return <ProjectBrowser3D project={project} />;
    }
    if (project.mediaKind === "phones") {
      return <ProjectPhones3D project={project} />;
    }
    return <ProjectSingleVisual project={project} />;
  };

  return (
    <article
      id={`wk-${project.id}`}
      className="wk-item sticky top-0 min-h-[100vh] w-full flex items-center overflow-hidden border-t border-[#EDECF1]/12"
      style={{ backgroundColor: project.tint }}
    >
      <div className="wk-shade absolute inset-0 bg-[#040306] opacity-0 pointer-events-none z-30" />

      <div className="wk-inner relative z-10 w-full px-[var(--m)] py-20 md:pt-20 md:pb-24 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-[2.2vw] items-center origin-center will-change-transform">
        {/* Media Frame (8 Cols) with External Figma Header, Selection Handles & Dimension Pill */}
        <div
          className={`${
            isEven ? "md:col-span-8 md:order-1" : "md:col-span-8 md:order-2"
          } order-1`}
        >
          <div className="group/wk relative">
            {/* FIG. XX — Title label above top-left */}
            <div className="wk-tag font-mono text-[11px] tracking-[0.08em] text-[#A4A2A9] group-hover/wk:text-[#EDECF1] transition-colors mb-2.5">
              FIG. {String(idx + 1).padStart(2, "0")} — {project.title}
            </div>

            <div
              ref={frameRef}
              role="button"
              tabIndex={0}
              data-cursor-box="true"
              data-own-figma-box="true"
              data-cursor-label="OPEN →"
              onClick={handleOpen}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleOpen();
                }
              }}
              onPointerMove={handleFrameMove}
              onPointerLeave={handleFrameLeave}
              className="wk-frame group relative w-full h-[320px] md:h-[min(70vh,46vw)] border border-[#EDECF1]/16 overflow-visible cursor-pointer"
            >
              <div className="wk-par w-full h-full overflow-hidden">{renderMedia()}</div>

              {/* Hover Figma Selection Border + 4 Corner Handles */}
              <div className="wk-sel hidden md:block absolute -inset-[1px] border border-[#EDECF1]/0 group-hover/wk:border-[#EDECF1]/85 scale-[1.015] group-hover/wk:scale-100 transition-all duration-300 pointer-events-none z-30">
                <span className="opacity-0 group-hover/wk:opacity-100 transition-opacity absolute -top-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
                <span className="opacity-0 group-hover/wk:opacity-100 transition-opacity absolute -top-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
                <span className="opacity-0 group-hover/wk:opacity-100 transition-opacity absolute -bottom-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
                <span className="opacity-0 group-hover/wk:opacity-100 transition-opacity absolute -bottom-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
              </div>

              {/* Centered Bottom Dimension Badge (e.g. 558 × 440) */}
              <div className="hidden md:block opacity-0 group-hover/wk:opacity-100 transition-opacity duration-200 absolute -bottom-7 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-[#EDECF1] text-[#0B0911] font-mono text-[10px] tabular-nums leading-tight pointer-events-none z-30">
                {dims.w} × {dims.h}
              </div>
            </div>
          </div>
        </div>

        {/* Project Info (4 Cols) */}
        <div
          className={`wk-info flex flex-col justify-center ${
            isEven ? "md:col-span-4 md:order-2" : "md:col-span-4 md:order-1"
          } order-2`}
        >
          <div className="mono text-[#A4A2A9] mb-3">0{idx + 1} / 06</div>

          <h3 className="wk-title mb-6">{project.title}</h3>

          <div className="border-t border-[var(--line)] pt-5 mb-5 space-y-2.5">
            <div className="grid grid-cols-[88px_1fr] items-center gap-3 mono text-[10.5px]">
              <span className="text-[#A4A2A9]/75">TYPE</span>
              <span className="flex flex-wrap items-center gap-2 text-[#EDECF1]">
                <span>{project.type}</span>
                {project.badge && (
                  <span className="px-2 py-0.5 border border-[#EDECF1]/35 text-[#EDECF1]/85 text-[9.5px]">
                    {project.badge}
                  </span>
                )}
              </span>
            </div>

            <div className="grid grid-cols-[88px_1fr] items-start gap-3 mono text-[10.5px]">
              <span className="text-[#A4A2A9]/75">SERVICES</span>
              <span className="text-[#EDECF1]/90">{project.services}</span>
            </div>
          </div>

          <p className="text-[var(--fg-2)] text-[length:var(--t-body)] leading-[1.5] mb-8 max-w-[38ch]">
            {project.desc}
          </p>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              className="px-5 py-3 border border-[#EDECF1]/35 bg-transparent text-[#EDECF1] font-mono text-[11px] uppercase tracking-[0.12em] hover:bg-[#EDECF1] hover:text-[#0B0911] transition-colors"
              onClick={() => {
                soundEngine.playTick(620, 0.04);
                onOpenProject(project);
              }}
            >
              VIEW CASE →
            </button>

            <a
              href={project.liveUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => soundEngine.playTick(560, 0.03)}
              className="mono text-[#A4A2A9] hover:text-[#B4A1FB] transition-colors"
            >
              VISIT LIVE ↗
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}

export const SelectedWork = React.memo(function SelectedWork({ onOpenProject }: SelectedWorkProps) {
  const stackRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const [activeCat, setActiveCat] = useState<"ALL" | WorkCategory>("ALL");
  const [query, setQuery] = useState("");
  const [hoveredArchive, setHoveredArchive] = useState<{
    project: ProjectItem;
    dir: "top" | "bottom";
  } | null>(null);

  const movePreview = (x: number, y: number) => {
    const el = previewRef.current;
    if (!el) return;
    const px = Math.min(x + 28, window.innerWidth - 340);
    const py = Math.max(80, y - 110);
    el.style.transform = `translate3d(${px}px, ${py}px, 0)`;
  };

  useEffect(() => {
    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray<HTMLElement>(".wk-item");
      items.forEach((item, index) => {
        if (index === items.length - 1) return;
        const inner = item.querySelector(".wk-inner");
        const shade = item.querySelector(".wk-shade");
        const nextItem = items[index + 1];
        if (!inner || !nextItem) return;

        gsap
          .timeline({
            scrollTrigger: {
              trigger: nextItem,
              start: "top bottom",
              end: "top top",
              scrub: true,
            },
          })
          .to(
            inner,
            {
              rotation: -4.5,
              yPercent: -12,
              scale: 0.94,
              ease: "none",
            },
            0
          )
          .to(
            shade,
            {
              opacity: 0.38,
              ease: "none",
            },
            0
          );
      });
    }, stackRef);

    return () => ctx.revert();
  }, []);

  const filteredProjects = useMemo(() => {
    return ALL_WORK_PROJECTS.filter((p) => {
      const matchesCat = activeCat === "ALL" || p.category === activeCat;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.domain.toLowerCase().includes(q) ||
        p.type.toLowerCase().includes(q) ||
        p.services.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [activeCat, query]);

  return (
    <section
      id="work"
      className="relative z-20 bg-[#0C0815] text-[#EDECF1] border-t border-[#EDECF1]/30 -mt-[100vh]"
    >
      {/* Work Section Header */}
      <div className="work-head px-[var(--m)] pt-24 md:pt-32 pb-14">
        <div className="eyebrow mb-8">
          <span className="eyebrow-box">04</span>
          <span>SELECTED PROJECTS</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end">
          <div className="md:col-span-9">
            <h2 id="h-work" className="sec-title">
              THE BUILD
              <br />
              ARCHIVE<span className="sq" />
            </h2>
          </div>
          <div className="md:col-span-3">
            <p className="text-[var(--fg-2)] text-[length:var(--t-body)] leading-[1.45] m-0">
              Not just websites. Real digital solutions built from ideas, engineered
              with precision and developed to deliver meaningful business experiences.
            </p>
          </div>
        </div>

        {/* Quick-jump index */}
        <div className="work-index hidden md:grid grid-cols-6 gap-4 mt-14 pt-5 border-t border-[var(--line)]">
          {PROJECTS.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                soundEngine.playTick(540, 0.03);
                const el = document.getElementById(`wk-${p.id}`);
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className="swap-trigger text-left font-mono text-[length:var(--t-label)] text-[#A4A2A9] hover:text-[#EDECF1] transition-colors flex items-center gap-2 truncate"
            >
              <span className="text-[#B4A1FB]">0{i + 1}</span>
              <SwapText text={p.title.split(" ")[0]} />
            </button>
          ))}
        </div>
      </div>

      {/* Sticky Stacked Project Cards */}
      <div ref={stackRef} className="wk-stack relative">
        {PROJECTS.map((project, idx) => (
          <WorkShowcaseCard
            key={project.id}
            project={project}
            idx={idx}
            onOpenProject={onOpenProject}
          />
        ))}
      </div>

      {/* COMPLETE ARCHIVE — ALL 31 LIVE PROJECTS */}
      <div
        id="all-work"
        className="relative z-20 bg-[#0C0815] px-[var(--m)] py-24 md:py-32 border-t border-[#EDECF1]/25"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
          <div>
            <div className="eyebrow mb-4">
              <span className="eyebrow-box">ARCHIVE</span>
              <span>ALL {ALL_WORK_PROJECTS.length} CLIENT WEBSITES</span>
            </div>
            <h3 className="font-display font-black uppercase text-[clamp(34px,5.2vw,84px)] leading-[0.88] tracking-[-0.04em] m-0">
              COMPLETE INDEX<span className="sq" />
            </h3>
          </div>

          <div className="w-full md:w-[320px]">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="FILTER BY NAME OR DOMAIN..."
              aria-label="Filter projects"
              className="w-full bg-[#140C23]/60 border border-[#EDECF1]/25 focus:border-[#B4A1FB] outline-none px-4 py-3 font-mono text-[11px] uppercase tracking-[0.1em] text-[#EDECF1] placeholder:text-[#A4A2A9]/60 transition-colors"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-10">
          {CATEGORIES.map((cat) => {
            const count =
              cat === "ALL"
                ? ALL_WORK_PROJECTS.length
                : ALL_WORK_PROJECTS.filter((p) => p.category === cat).length;
            const active = activeCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  soundEngine.playTick(540, 0.03);
                  setActiveCat(cat);
                }}
                className={`px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.1em] border transition-colors ${
                  active
                    ? "bg-[#B4A1FB] text-[#0B0911] border-[#B4A1FB]"
                    : "bg-transparent text-[#A4A2A9] border-[#EDECF1]/20 hover:border-[#EDECF1]/60 hover:text-[#EDECF1]"
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        {/* 31-Project Numbered Editorial Rows with Thumbnails */}
        <div className="border-t border-[var(--line)]">
          {filteredProjects.map((project) => {
            const isHovered = hoveredArchive?.project.id === project.id;
            const dir = isHovered ? hoveredArchive.dir : "bottom";
            return (
              <div
                key={project.id}
                data-dir={dir}
                onPointerEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const d =
                    e.clientY - rect.top < rect.height / 2 ? "top" : "bottom";
                  setHoveredArchive({ project, dir: d });
                  requestAnimationFrame(() => movePreview(e.clientX, e.clientY));
                }}
                onPointerMove={(e) => {
                  movePreview(e.clientX, e.clientY);
                }}
                onPointerLeave={() => setHoveredArchive(null)}
                className={`svc-row py-4 md:py-5 px-2 md:px-4 ${
                  isHovered ? "is-hover" : ""
                }`}
              >
                <div className="svc-wipe" aria-hidden="true" />

                <div className="relative z-10 grid grid-cols-1 md:grid-cols-[4vw_96px_1.4fr_1fr_1fr_auto] gap-y-3 gap-x-4 items-center">
                  <div className="mono opacity-70 hidden md:block">
                    {project.num}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTick(600, 0.04);
                      onOpenProject(project);
                    }}
                    className="w-full md:w-[96px] aspect-[16/10] border border-current/25 overflow-hidden bg-[#140C23] shrink-0"
                    aria-label={`Open ${project.title}`}
                  >
                    <img
                      src={project.image}
                      alt={project.title}
                      loading="lazy"
                      className="w-full h-full object-cover object-top"
                    />
                  </button>

                  <div className="flex items-center gap-3">
                    <span className="mono opacity-65 md:hidden">
                      {project.num}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTick(600, 0.04);
                        onOpenProject(project);
                      }}
                      className="text-left font-display font-black uppercase text-[clamp(20px,2vw,32px)] leading-none tracking-[-0.03em]"
                    >
                      {project.title}
                    </button>
                  </div>

                  <div className="mono text-[10.5px] opacity-75">
                    {project.type}
                  </div>

                  <div className="mono text-[10.5px] opacity-75 truncate">
                    {project.domain}
                  </div>

                  <div className="flex items-center gap-5 md:justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTick(600, 0.04);
                        onOpenProject(project);
                      }}
                      className="mono text-[10.5px] underline underline-offset-4 hover:opacity-75"
                    >
                      CASE →
                    </button>
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => soundEngine.playTick(660, 0.04)}
                      className="px-3 py-1.5 border border-current font-mono text-[10.5px] uppercase tracking-[0.1em] hover:bg-[#B4A1FB] hover:text-[#0B0911] hover:border-[#B4A1FB] transition-colors whitespace-nowrap"
                    >
                      LIVE SITE ↗
                    </a>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredProjects.length === 0 && (
            <div className="py-12 text-center mono text-[#A4A2A9]">
              NO PROJECTS MATCHING &ldquo;{query}&rdquo;
            </div>
          )}
        </div>

        {/* Desktop Floating Live Preview Card on Row Hover */}
        {hoveredArchive && (
          <div
            ref={previewRef}
            className="hidden lg:block fixed top-0 left-0 pointer-events-none z-40 w-[300px] aspect-[16/10] border border-[#B4A1FB]/60 bg-[#0C0815] overflow-hidden shadow-2xl will-change-transform"
          >
            <img
              src={hoveredArchive.project.image}
              alt=""
              decoding="async"
              className="w-full h-full object-cover object-top"
            />
            <div className="absolute bottom-0 inset-x-0 px-2.5 py-1.5 bg-[#0C0815]/90 border-t border-[#EDECF1]/15 flex items-center justify-between font-mono text-[9.5px] text-[#EDECF1]">
              <span>{hoveredArchive.project.domain}</span>
              <span className="text-[#B4A1FB]">{hoveredArchive.project.num}</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
});
