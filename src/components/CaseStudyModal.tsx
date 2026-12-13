"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { motion, AnimatePresence } from "framer-motion";
import { ALL_WORK_PROJECTS, ProjectItem, BRAND } from "@/data/portfolio";
import { soundEngine } from "@/lib/sound";

interface CaseStudyModalProps {
  project: ProjectItem | null;
  soundOn: boolean;
  onToggleSound: () => void;
  onClose: () => void;
  onSelectProject: (p: ProjectItem) => void;
}

export function CaseStudyModal({
  project,
  soundOn,
  onToggleSound,
  onClose,
  onSelectProject,
}: CaseStudyModalProps) {
  const [holding, setHolding] = useState(false);
  const stairsRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const advancingRef = useRef(false);

  useEffect(() => {
    if (!project) return;
    soundEngine.ui("open", 0.5);
    const prevTitle = document.title;
    document.title = `${project.title} · ${BRAND.fullName}`;
    window.history.replaceState(null, "", `#${project.id}`);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        soundEngine.ui("close", 0.5);
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";

    return () => {
      document.title = prevTitle;
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [project, onClose]);

  if (!project) return null;

  const idx = ALL_WORK_PROJECTS.findIndex((p) => p.id === project.id);
  const nextProject =
    ALL_WORK_PROJECTS[(idx + 1) % ALL_WORK_PROJECTS.length];

  const handleClose = () => {
    soundEngine.ui("close", 0.5);
    onClose();
  };

  const handleNext = () => {
    if (advancingRef.current) return;
    soundEngine.ui("next");
    const stairsEl = stairsRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!stairsEl || reduced) {
      onSelectProject(nextProject);
      if (viewRef.current) viewRef.current.scrollTop = 0;
      return;
    }

    advancingRef.current = true;
    const bars = Array.from(stairsEl.children) as HTMLElement[];
    stairsEl.style.visibility = "visible";

    gsap
      .timeline({
        onComplete: () => {
          stairsEl.style.visibility = "hidden";
          advancingRef.current = false;
        },
      })
      .fromTo(
        bars,
        { scaleY: 0, transformOrigin: "50% 100%" },
        { scaleY: 1, duration: 0.36, ease: "power3.in", stagger: 0.025 }
      )
      .add(() => {
        onSelectProject(nextProject);
        if (viewRef.current) viewRef.current.scrollTop = 0;
      })
      .to({}, { duration: 0.08 })
      .to(bars, {
        scaleY: 0,
        transformOrigin: "50% 0%",
        duration: 0.52,
        ease: "expo.out",
        stagger: 0.025,
      });
  };

  return (
    <AnimatePresence>
      <motion.div
        ref={viewRef}
        key={project.id}
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="case-view fixed inset-0 z-[80] bg-[#0C0815] text-[#EDECF1] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label={`${project.title} case study`}
      >
        {/* Top Fixed Modal Chrome */}
        <div className="fixed top-6 inset-x-0 z-[90] flex items-center justify-between px-[var(--m)] pointer-events-none">
          <div className="mono text-[#A4A2A9] hidden md:block">
            {project.num} / {ALL_WORK_PROJECTS.length} — {project.title}
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="pointer-events-auto mx-auto md:mx-0 px-5 py-2 rounded-full bg-[#EDECF1] text-[#0B0911] font-mono text-[11px] font-medium uppercase tracking-[0.12em] hover:bg-[#B4A1FB] transition-colors"
          >
            CLOSE ESC
          </button>

          <div className="pointer-events-auto hidden md:flex items-center gap-5">
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-1.5 border border-[#B4A1FB] bg-[#0C0815]/85 text-[#B4A1FB] hover:bg-[#B4A1FB] hover:text-[#0B0911] font-mono text-[11px] uppercase tracking-[0.1em] transition-colors"
            >
              VISIT LIVE ↗
            </a>
            <button
              type="button"
              onClick={onToggleSound}
              className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#EDECF1]/85"
            >
              <span className="hs-bars" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
              <span>{soundOn ? "SOUND ON" : "SOUND OFF"}</span>
            </button>
          </div>
        </div>

        {/* 100vh Interactive Case Hero */}
        <div
          className="relative h-[88vh] md:h-[100vh] w-full flex flex-col justify-end px-[var(--m)] pb-14 pt-28 border-b border-[var(--line)] overflow-hidden"
          style={{ backgroundColor: project.tint }}
          data-cursor-label={holding ? "RELEASE" : "HOLD"}
          onPointerDown={() => {
            setHolding(true);
            soundEngine.ui("open", 0.5, 0.7);
          }}
          onPointerUp={() => {
            if (holding) soundEngine.ui("close", 0.5, 0.9);
            setHolding(false);
          }}
          onPointerLeave={() => {
            if (holding) soundEngine.ui("close", 0.5, 0.9);
            setHolding(false);
          }}
        >
          <div
            className="absolute inset-0 transition-transform duration-700"
            style={{ transform: holding ? "scale(1.09)" : "scale(1)" }}
          >
            {project.image && (
              <img
                src={project.image}
                alt={project.title}
                className="w-full h-full object-cover object-top opacity-45"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0C0815] via-[#0C0815]/55 to-transparent" />
          </div>

          <div className="relative z-10 max-w-6xl">
            <div className="flex flex-wrap items-center gap-3 mono text-[#B4A1FB] mb-4">
              <span>CASE {project.num}</span>
              <span>·</span>
              <span>{project.type}</span>
              <span>·</span>
              <span>{project.domain}</span>
            </div>
            <h1 className="sec-title mb-6">{project.title}</h1>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <p className="font-display font-medium text-[clamp(18px,1.8vw,30px)] leading-[1.28] text-[#EDECF1]/90 max-w-[44ch] m-0">
                {project.lede}
              </p>
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="btn--solid shrink-0 self-start md:self-auto"
              >
                <span>VISIT LIVE WEBSITE ↗</span>
              </a>
            </div>
          </div>
        </div>

        {/* Inspector Metadata + KPI Strip */}
        <div className="px-[var(--m)] py-16 md:py-24 border-b border-[var(--line)]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 mb-16">
            <div className="md:col-span-7">
              <div className="mono text-[#A4A2A9] mb-4">OVERVIEW</div>
              <p className="text-[clamp(18px,1.5vw,26px)] leading-[1.35] text-[#EDECF1] m-0">
                {project.desc}
              </p>
            </div>
            <div className="md:col-span-5 grid grid-cols-2 gap-y-5 gap-x-6 border-t md:border-t-0 md:border-l border-[var(--line)] pt-6 md:pt-0 md:pl-8">
              <div>
                <div className="mono text-[#A4A2A9] mb-1">CLIENT</div>
                <div className="text-sm">{project.client}</div>
              </div>
              <div>
                <div className="mono text-[#A4A2A9] mb-1">LIVE URL</div>
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-[#B4A1FB] underline underline-offset-4 break-all"
                >
                  {project.domain} ↗
                </a>
              </div>
              <div>
                <div className="mono text-[#A4A2A9] mb-1">ROLE</div>
                <div className="text-sm">{project.role}</div>
              </div>
              <div>
                <div className="mono text-[#A4A2A9] mb-1">DELIVERABLES</div>
                <div className="text-sm">{project.deliverables}</div>
              </div>
            </div>
          </div>

          {/* 4-column KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 border-t border-b border-[var(--line)]">
            {project.metrics.map((m, i) => (
              <div
                key={m.label}
                className={`py-8 px-4 md:px-6 ${
                  i > 0 ? "border-l border-[var(--line)]" : ""
                }`}
              >
                <div className="mono text-[#A4A2A9] mb-3">{m.label}</div>
                <div
                  className={`font-display font-black text-[clamp(26px,3.6vw,54px)] leading-none tracking-[-0.04em] ${
                    m.accent ? "text-[#B4A1FB]" : "text-[#EDECF1]"
                  }`}
                >
                  {m.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Narrative Blocks */}
        <div className="px-[var(--m)] py-16 md:py-24 space-y-20">
          {project.blocks.map((b) => (
            <div
              key={b.num}
              className="cd-block grid grid-cols-1 md:grid-cols-12 gap-8 items-start"
            >
              <div className="md:col-span-5">
                <div className="mono text-[#B4A1FB] mb-3">CHAPTER {b.num}</div>
                <h2 className="font-display font-black uppercase text-[clamp(28px,3.2vw,52px)] leading-[0.9] tracking-[-0.03em] mb-4">
                  {b.heading}
                </h2>
                <p className="text-[#EDECF1]/80 leading-[1.55]">{b.body}</p>
              </div>
              <div className="md:col-span-7 border border-[var(--line)] bg-[#140C23]/40 p-4 md:p-6">
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#090711] flex items-center justify-center">
                  <img
                    src={project.image}
                    alt={b.heading}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                {b.caption && (
                  <div className="mono text-[#A4A2A9] mt-3">{b.caption}</div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Next Project Footer */}
        <button
          type="button"
          onClick={handleNext}
          className="w-full text-left px-[var(--m)] py-20 border-t border-[var(--line)] bg-[#140C23]/40 hover:bg-[#EDECF1] hover:text-[#0B0911] transition-colors group"
        >
          <div className="mono text-[#A4A2A9] group-hover:text-[#0B0911]/70 mb-4">
            NEXT PROJECT — {nextProject.num} / {ALL_WORK_PROJECTS.length}
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="sec-title">{nextProject.title}</span>
            <span className="font-display font-black text-4xl md:text-6xl transition-transform group-hover:translate-x-3">
              →
            </span>
          </div>
        </button>

        {/* 10-column Stair Wipe Overlay for Next Project transition */}
        <div ref={stairsRef} className="cv-stairs" aria-hidden="true">
          {Array.from({ length: 10 }, (_, idx) => (
            <i key={idx} />
          ))}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
