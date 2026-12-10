"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SERVICES, STACK_TOOLS } from "@/data/portfolio";
import { soundEngine } from "@/lib/sound";

gsap.registerPlugin(ScrollTrigger);

export function ServicesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [hoveredRow, setHoveredRow] = useState<{
    idx: number;
    dir: "top" | "bottom";
  } | null>(null);
  const [previewPos, setPreviewPos] = useState({ x: 0, y: 0 });
  const [hoveredTool, setHoveredTool] = useState<string | null>(null);

  // Per-character staggered clip reveal on "WHAT I DO."
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".svc-char", {
        yPercent: 115,
        opacity: 0,
        duration: 0.75,
        stagger: 0.025,
        ease: "power4.out",
        scrollTrigger: {
          trigger: "#services",
          start: "top 75%",
          once: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  const handleRowEnter = (idx: number, e: React.PointerEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const dir = e.clientY - rect.top < rect.height / 2 ? "top" : "bottom";
    setHoveredRow({ idx, dir });
    soundEngine.playTick(480 + idx * 45, 0.025);
  };

  const handleRowMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    setPreviewPos({ x: e.clientX, y: e.clientY });
  };

  const titleWords = ["WHAT", "I DO."];

  return (
    <section
      id="services"
      ref={sectionRef}
      className="relative z-20 bg-[#0C0815] text-[#EDECF1] -mt-[28vh] pt-28 md:pt-36 pb-20 border-t border-[var(--line)]"
    >
      {/* Header */}
      <div className="svc-head px-[var(--m)] mb-16 md:mb-20">
        <div className="eyebrow mb-8">
          <span className="eyebrow-box">06</span>
          <span>SERVICES</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end">
          <div className="md:col-span-7">
            <h2 className="sec-title">
              {titleWords.map((line, lineIdx) => (
                <span key={line} className="block overflow-hidden">
                  {line.split("").map((ch, ci) => (
                    <span
                      key={`${lineIdx}-${ci}`}
                      className="svc-char inline-block"
                    >
                      {ch === " " ? "\u00A0" : ch}
                    </span>
                  ))}
                </span>
              ))}
            </h2>
          </div>

          <div className="md:col-span-5">
            <p className="text-[var(--fg-2)] text-[length:var(--t-body)] leading-[1.5] m-0 max-w-[44ch]">
              I design brands, socials and websites: everything a brand needs in a world
              that moves this fast. Anything you can think of, I can visualise and make
              real.
            </p>
          </div>
        </div>
      </div>

      {/* 5 Numbered Service Rows */}
      <div className="svc-list px-[var(--m)]">
        {SERVICES.map((svc, idx) => {
          const isHovered = hoveredRow?.idx === idx;
          const dir = isHovered ? hoveredRow.dir : "bottom";
          return (
            <a
              key={svc.num}
              href={svc.href}
              data-dir={dir}
              onPointerEnter={(e) => handleRowEnter(idx, e)}
              onPointerMove={handleRowMove}
              onPointerLeave={() => setHoveredRow(null)}
              onClick={(e) => {
                e.preventDefault();
                soundEngine.playTick(600, 0.04);
                const targetId = svc.href.replace("#", "wk-");
                const el = document.getElementById(targetId);
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className={`svc-row block py-7 md:py-9 px-2 md:px-4 ${
                isHovered ? "is-hover" : ""
              }`}
            >
              <div className="svc-wipe" aria-hidden="true" />

              <div className="relative z-10 grid grid-cols-[9vw_1fr_8vw] md:grid-cols-[7vw_1.25fr_1fr_6vw] gap-y-3 gap-x-4 items-center">
                <div className="mono text-[#A4A2A9] group-hover:text-inherit">
                  {svc.num}
                </div>

                <h3 className="svc-t transition-transform duration-500 ease-out">
                  {svc.title}
                </h3>

                <div className="col-start-2 md:col-start-3 flex flex-col gap-2">
                  <p className="text-sm md:text-[length:var(--t-body)] opacity-80 m-0 leading-[1.4]">
                    {svc.desc}
                  </p>
                  <div className="mono text-[10.5px] opacity-65">{svc.tags}</div>
                </div>

                <div className="svc-arrow col-start-3 row-start-1 md:col-start-4 text-right font-display font-bold text-2xl md:text-3xl transition-transform duration-300">
                  ↗
                </div>
              </div>
            </a>
          );
        })}
      </div>

      {/* Floating Cursor-Tracking Preview Image (desktop) */}
      {hoveredRow !== null && (
        <div
          className="hidden md:block fixed pointer-events-none z-40 w-[230px] aspect-[4/3] border border-[#EDECF1]/35 overflow-hidden shadow-2xl transition-opacity duration-200"
          style={{
            left: previewPos.x + 24,
            top: previewPos.y - 90,
          }}
        >
          <img
            src={SERVICES[hoveredRow.idx].previewImage}
            alt=""
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* 08 Tools / Stack Ticker */}
      <div className="ll mt-24 md:mt-32">
        <div className="px-[var(--m)] mb-8 flex items-center gap-3">
          <span className="eyebrow-box mono">STACK</span>
          <span className="mono text-[#A4A2A9]">DAILY DRIVERS</span>
        </div>

        <div className="ll-wrap overflow-hidden border-t border-b border-[var(--line)] py-7 md:py-10">
          <div className="ll-track">
            {[...STACK_TOOLS, ...STACK_TOOLS].map((tool, idx) => {
              const dimmed = hoveredTool !== null && hoveredTool !== tool.name;
              return (
                <div
                  key={`${tool.name}-${idx}`}
                  data-cursor-box="true"
                  onPointerEnter={() => setHoveredTool(tool.name)}
                  onPointerLeave={() => setHoveredTool(null)}
                  className={`inline-flex items-center gap-5 px-6 md:px-9 transition-opacity duration-300 ${
                    dimmed ? "opacity-25" : "opacity-100"
                  }`}
                >
                  <span className="inline-flex items-center justify-center w-[0.72em] h-[0.72em] text-[clamp(38px,5.2vw,104px)] border border-[#EDECF1]/32 bg-[#EDECF1]/[0.04]">
                    <span className="font-mono text-[0.26em] tracking-wider text-[#B4A1FB]">
                      {tool.short}
                    </span>
                  </span>
                  <span className="font-display font-black uppercase text-[11vw] md:text-[clamp(38px,5.2vw,104px)] leading-none tracking-[-0.035em] whitespace-nowrap">
                    {tool.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
