"use client";

import React, { useEffect, useRef, useState } from "react";
import { BRAND, DISCIPLINE_TAGS } from "@/data/portfolio";
import { soundEngine } from "@/lib/sound";

interface HeroIdentityProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  onWatchFilm: () => void;
  onSeeWork: () => void;
  onConnect?: () => void;
  onTitleHover?: () => void;
}

const FOCUS_LABELS = [
  "/ WORDPRESS & SHOPIFY",
  "/ FULL-STACK DEVELOPER",
  "/ CMS & E-COMMERCE",
];

export const HeroIdentity = React.memo(function HeroIdentity({
  sectionRef,
  onWatchFilm,
  onSeeWork,
  onConnect,
  onTitleHover,
}: HeroIdentityProps) {
  const [disciplineProgress, setDisciplineProgress] = useState(0);
  const [focusIdx, setFocusIdx] = useState(0);
  const lastGlitchRef = useRef(0);
  const crossedHalfRef = useRef(false);
  const filledCountRef = useRef(0);

  // Track Hero->Discipline scroll progress locally only while Hero is in view
  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -40) {
        setDisciplineProgress((prev) => (prev === 1 ? prev : 1));
        return;
      }
      const run = Math.max(1, rect.height - window.innerHeight);
      const nextDp = Math.max(0, Math.min(1, -rect.top / run));
      setDisciplineProgress((prev) => (Math.abs(prev - nextDp) < 0.004 && nextDp !== 0 && nextDp !== 1 ? prev : nextDp));
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [sectionRef]);

  // Discipline transition sound arpeggio + per-tag tick chimes
  useEffect(() => {
    const overHalf = disciplineProgress > 0.5;
    if (overHalf !== crossedHalfRef.current) {
      crossedHalfRef.current = overHalf;
      soundEngine.run(6, { rise: overHalf, gap: overHalf ? 0.055 : 0.045 });
    }
    const nextFilled = DISCIPLINE_TAGS.filter((_, idx) => disciplineProgress >= 0.72 + idx * 0.05).length;
    if (nextFilled > filledCountRef.current) {
      for (let i = filledCountRef.current; i < nextFilled; i++) {
        window.setTimeout(
          () => soundEngine.ui("tick", 0.85, Math.pow(2, (i * 3) / 12), true),
          (i - filledCountRef.current) * 70
        );
      }
    }
    filledCountRef.current = nextFilled;
  }, [disciplineProgress]);

  // Cycle TrueFocus bracketed label
  useEffect(() => {
    const id = window.setInterval(() => {
      setFocusIdx((i) => (i + 1) % FOCUS_LABELS.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, []);

  const handleTitleEnter = () => {
    const now = performance.now();
    if (now - lastGlitchRef.current > 900) {
      lastGlitchRef.current = now;
      onTitleHover?.();
    }
  };

  // Smooth phase interpolation synced with WebGLStage 3-act choreography
  const heroFade = Math.max(0, 1 - disciplineProgress * 5.2);
  const discReveal = Math.max(0, Math.min(1, (disciplineProgress - 0.62) / 0.22));

  return (
    <section
      id="identity"
      ref={sectionRef}
      style={{ height: "var(--hero-run)" }}
      className="relative z-10"
      data-stage-drag="true"
    >
      <div
        className="pin sticky top-0 h-[100vh] w-full overflow-hidden flex flex-col justify-between"
        data-cursor-label={disciplineProgress < 0.35 ? "DRAG" : ""}
      >
        {/* Accessible screen-reader heading & tagline (visually rendered by WebGLStage) */}
        <h1 className="sr-only">I&apos;M {BRAND.fullName} — WORDPRESS &amp; SHOPIFY FULL-STACK DEVELOPER</h1>
        <p className="sr-only">
          I AM A WORDPRESS &amp; SHOPIFY FULL-STACK DEVELOPER. ENGINEERED FOR PERFORMANCE.
        </p>

        {/* Interactive hover hitbox over the WebGL title for horizontal band glitch */}
        {heroFade > 0.25 && (
          <div
            onPointerEnter={handleTitleEnter}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[82vw] md:w-[70vw] h-[22vh] z-20 cursor-pointer"
            aria-hidden="true"
          />
        )}

        {/* Accessible Discipline Title (visually rendered & dual-tone inverted by WebGLStage) */}
        <div className="sr-only">WEB DEVELOPER</div>

        {/* Hero Foreground UI (.hero-ui) */}
        <div
          className="hero-ui relative z-20 h-full w-full flex flex-col justify-between px-[var(--m)] pt-[calc(var(--frame)+78px)] pb-[calc(var(--frame)+56px)] pointer-events-none"
          style={{
            opacity: heroFade < 0.99 ? heroFade : undefined,
            pointerEvents: heroFade > 0.25 ? "auto" : "none",
          }}
        >
          {/* Top-left horizontal TrueFocus discipline bar matching reference */}
          <div className="hero-sub flex flex-wrap items-center gap-3 md:gap-7 pointer-events-none mix-blend-difference">
            {FOCUS_LABELS.map((label, idx) => {
              const active = idx === focusIdx;
              return (
                <div
                  key={label}
                  className={`relative px-2.5 py-1 font-mono text-[length:var(--t-label)] tracking-[0.1em] uppercase transition-all duration-300 ${
                    active ? "text-white" : "text-white/45"
                  }`}
                >
                  {active && (
                    <span className="tf-frame absolute inset-0 pointer-events-none">
                      <span className="absolute top-0 left-0 w-1.5 h-1.5 border-t border-l border-white/85" />
                      <span className="absolute top-0 right-0 w-1.5 h-1.5 border-t border-r border-white/85" />
                      <span className="absolute bottom-0 left-0 w-1.5 h-1.5 border-b border-l border-white/85" />
                      <span className="absolute bottom-0 right-0 w-1.5 h-1.5 border-b border-r border-white/85" />
                    </span>
                  )}
                  {label}
                </div>
              );
            })}
          </div>

          {/* Bottom Row: Spacer left, Scroll cue center, CTAs right */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="hidden md:block w-[24ch]" aria-hidden="true" />

            {/* Center vertical scroll cue */}
            <div className="hero-scroll hidden md:flex flex-col items-center gap-2 pb-1">
              <div className="scroll-cue-line" />
            </div>

            {/* Right CTAs */}
            <div className="hero-ctas grid grid-cols-2 md:flex items-center gap-2.5 md:gap-3 pointer-events-auto">
              <button
                type="button"
                className="btn--solid whitespace-nowrap h-[46px] md:h-auto px-3 md:px-[22px] text-[10.5px] md:text-[length:var(--t-label)] shadow-[0_0_0_1px_#0B0911] md:shadow-none"
                onClick={() => {
                  soundEngine.playTick(580, 0.04);
                  onSeeWork();
                }}
              >
                <span>SEE MY WORK ↓</span>
              </button>
              <button
                type="button"
                className="btn--ghost whitespace-nowrap h-[46px] md:h-auto px-3 md:px-[22px] text-[10.5px] md:text-[length:var(--t-label)]"
                onClick={() => {
                  soundEngine.playTick(680, 0.04);
                  if (onConnect) {
                    onConnect();
                  } else {
                    onWatchFilm();
                  }
                }}
              >
                <span>LET&apos;S CONNECT ↗</span>
              </button>
            </div>
          </div>
        </div>

        {/* Discipline Foreground Copy (.discipline) — 03 / 08 — DISCIPLINE */}
        <div
          id="discipline"
          className="discipline absolute inset-0 z-20 flex flex-col justify-between px-[var(--m)] pt-[calc(var(--frame)+84px)] pb-[calc(var(--frame)+68px)] pointer-events-none"
          style={{ opacity: discReveal }}
        >
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
            {/* Top-left lede */}
            <div className="max-w-[18ch]">
              <div className="mono text-[#0B0911]/60 mb-3">03 / DISCIPLINE</div>
              <p className="discipline-lede font-display font-bold text-[#0B0911] text-[clamp(22px,2.2vw,40px)] leading-[1.08] tracking-[-0.025em] m-0">
                Ideas engineered.
                <br />
                Experiences Delivered.
              </p>
            </div>

            {/* Top-right discipline tags with scroll-filled lavender checkboxes */}
            <div className="discipline-tags flex flex-wrap md:flex-col md:items-end gap-2 md:gap-2.5">
              {DISCIPLINE_TAGS.map((tag, idx) => {
                const threshold = 0.72 + idx * 0.05;
                const filled = disciplineProgress >= threshold;
                return (
                  <div
                    key={tag}
                    className="inline-flex items-center gap-2.5 px-2.5 py-1 md:p-0 bg-[#EDECF1] md:bg-transparent border border-[#0B0911]/20 md:border-0 font-mono text-[10px] md:text-[length:var(--t-label)] text-[#0B0911] tracking-[0.1em] uppercase"
                  >
                    <span>{tag}</span>
                    <span
                      className="inline-block w-[0.55em] h-[0.55em] border border-[#0B0911] transition-colors duration-300"
                      style={{
                        backgroundColor: filled ? "#B4A1FB" : "transparent",
                        borderColor: filled ? "#0B0911" : "rgba(11, 9, 17, 0.45)",
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
