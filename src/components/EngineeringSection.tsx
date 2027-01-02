"use client";

import React from "react";
import { ENGINEERING_PROJECTS } from "@/data/portfolio";
import { soundEngine } from "@/lib/sound";

/**
 * Software Engineering Portfolio showcase (AutoSpot Car Rental & VoteChain).
 * Displays live deployment links, architecture metrics, tech stacks, and downloadable PDF reports.
 */
export const EngineeringSection = React.memo(function EngineeringSection() {
  return (
    <section
      id="engineering"
      className="relative z-20 bg-[#0C0815] text-[#EDECF1] px-[var(--m)] py-24 md:py-32 border-t border-[var(--line)]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-14">
        <div>
          <div className="eyebrow mb-6">
            <span className="eyebrow-box">ENG</span>
            <span>ENGINEERING PORTFOLIO</span>
          </div>
          <h2 className="font-display font-black uppercase text-[clamp(34px,5.2vw,84px)] leading-[0.88] tracking-[-0.04em] m-0">
            SOFTWARE
            <br />
            SYSTEMS<span className="sq" />
          </h2>
        </div>

        <p className="text-[var(--fg-2)] text-[length:var(--t-body)] leading-[1.55] max-w-[44ch] m-0">
          Scalable full-stack and cryptographic systems engineered with Python (Django), PHP, and
          indexed MySQL architectures — complete with technical project reports.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {ENGINEERING_PROJECTS.map((proj) => (
          <article
            key={proj.id}
            className="group relative flex flex-col justify-between border border-[var(--line)] bg-[#110C1D]/70 p-6 md:p-8 hover:border-[#B4A1FB]/70 transition-colors duration-300"
          >
            {/* 4 Corner Handles */}
            <span className="absolute -top-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
            <span className="absolute -top-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
            <span className="absolute -bottom-[3.5px] -left-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />
            <span className="absolute -bottom-[3.5px] -right-[3.5px] w-[7px] h-[7px] bg-[#EDECF1] border border-[#B4A1FB]" />

            <div>
              {/* Top Bar */}
              <div className="flex items-center justify-between gap-4 pb-5 mb-6 border-b border-[var(--line-faint)]">
                <div className="flex items-center gap-3">
                  <span className="mono text-[#B4A1FB]">{proj.num}</span>
                  <span className="mono text-[#A4A2A9]">{proj.category}</span>
                </div>
                {proj.liveUrl && (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-[#B4A1FB]/40 font-mono text-[10px] uppercase tracking-[0.08em] text-[#B4A1FB]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#B4A1FB] animate-pulse" />
                    LIVE SITE
                  </span>
                )}
              </div>

              {/* Header + Thumbnail */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-5 mb-6">
                <div className="w-20 h-20 shrink-0 border border-[var(--line)] overflow-hidden bg-[#0C0815]">
                  <img
                    src={proj.image}
                    alt={proj.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div>
                  <h3 className="font-display font-bold text-[clamp(20px,1.8vw,28px)] leading-[1.12] tracking-[-0.02em] text-[#EDECF1] mb-1.5">
                    {proj.title}
                  </h3>
                  <p className="mono text-[11px] text-[#A4A2A9] m-0">{proj.subtitle}</p>
                </div>
              </div>

              {/* Description */}
              <p className="text-[var(--fg-2)] text-[length:var(--t-body)] leading-[1.6] mb-6">
                {proj.summary}
              </p>

              {/* Metrics */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                {proj.highlights.map((m) => (
                  <div
                    key={m.label}
                    className="border border-[var(--line-faint)] bg-[#0C0815]/80 px-4 py-3"
                  >
                    <div className="font-display font-bold text-lg md:text-xl text-[#B4A1FB]">
                      {m.value}
                    </div>
                    <div className="mono text-[10px] text-[#A4A2A9] uppercase mt-0.5">
                      {m.label}
                    </div>
                  </div>
                ))}
              </div>

              {/* Tech Stack */}
              <div className="flex flex-wrap gap-2 mb-8">
                {proj.stack.map((tech) => (
                  <span
                    key={tech}
                    className="px-2.5 py-1 border border-[var(--line)] font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#EDECF1]/85"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {/* Action Links: Live Website & PDF Report */}
            <div className="flex flex-wrap items-center gap-3 pt-5 border-t border-[var(--line-faint)]">
              {proj.liveUrl && (
                <a
                  href={proj.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => soundEngine.playTick(620, 0.04)}
                  className="btn--solid text-[11px] px-4 py-2.5 inline-flex items-center gap-2"
                >
                  <span>LIVE WEBSITE ↗</span>
                </a>
              )}
              {proj.reportPdf && proj.reportLabel && (
                <a
                  href={proj.reportPdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => soundEngine.playTick(540, 0.04)}
                  className="btn--ghost text-[11px] px-4 py-2.5 inline-flex items-center gap-2"
                >
                  <span>{proj.reportLabel} ↗</span>
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
});
