"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SERVICES, STACK_TOOLS } from "@/data/portfolio";
import { soundEngine } from "@/lib/sound";

gsap.registerPlugin(ScrollTrigger);

export const ServicesSection = React.memo(function ServicesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);
  const lastTrailRef = useRef({ x: -999, y: -999, pitch: 0 });
  const [hoveredRow, setHoveredRow] = useState<{
    idx: number;
    dir: "top" | "bottom";
  } | null>(null);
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

  const spawnTrailCard = (idx: number, x: number, y: number, vx: number, vy: number) => {
    const host = trailRef.current;
    if (!host || window.innerWidth <= 760) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const svc = SERVICES[idx] ?? SERVICES[0];
    const pitch = 0.85 + ((lastTrailRef.current.pitch % 5) * 0.08);
    lastTrailRef.current.pitch += 1;
    soundEngine.ui("drop", x / Math.max(1, window.innerWidth), pitch);

    const card = document.createElement("div");
    card.className = "svc-trail-i";
    const img = document.createElement("img");
    img.src = svc.previewImage;
    img.alt = "";
    card.appendChild(img);
    host.appendChild(card);

    const rot = (Math.random() - 0.5) * 16;
    const dx = Math.max(-40, Math.min(40, vx * 0.45));
    const dy = Math.max(-30, Math.min(30, vy * 0.45));
    const startX = x - 85;
    const startY = y - 105;

    gsap
      .timeline({ onComplete: () => card.remove() })
      .fromTo(
        card,
        {
          x: startX,
          y: startY,
          scale: 0.72,
          rotation: rot - 6,
          opacity: 0,
        },
        {
          x: startX + dx * 0.4,
          y: startY + dy * 0.4,
          scale: 1,
          rotation: rot,
          opacity: 1,
          duration: 0.28,
          ease: "back.out(1.8)",
        }
      )
      .to(
        card,
        {
          x: startX + dx,
          y: startY + dy + 22,
          scale: 0.88,
          opacity: 0,
          duration: 0.52,
          ease: "power2.in",
        },
        "+=0.14"
      );
  };

  const handleRowEnter = (idx: number, e: React.PointerEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const dir = e.clientY - rect.top < rect.height / 2 ? "top" : "bottom";
    setHoveredRow({ idx, dir });
    lastTrailRef.current.x = e.clientX;
    lastTrailRef.current.y = e.clientY;
    spawnTrailCard(idx, e.clientX, e.clientY, 0, -10);
  };

  const handleRowMove = (idx: number, e: React.PointerEvent<HTMLAnchorElement>) => {
    const dx = e.clientX - lastTrailRef.current.x;
    const dy = e.clientY - lastTrailRef.current.y;
    if (dx * dx + dy * dy >= 68 * 68) {
      lastTrailRef.current.x = e.clientX;
      lastTrailRef.current.y = e.clientY;
      spawnTrailCard(idx, e.clientX, e.clientY, dx, dy);
    }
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
              From WordPress &amp; Shopify storefronts to full-stack Python, Django &amp; PHP
              systems — everything a brand or business needs to launch fast and scale cleanly.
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
              onPointerMove={(e) => handleRowMove(idx, e)}
              onPointerLeave={() => setHoveredRow(null)}
              onClick={(e) => {
                e.preventDefault();
                soundEngine.playTick(600, 0.04);
                const rawId = svc.href.replace("#", "");
                const el =
                  document.getElementById(rawId) ||
                  document.getElementById(`wk-${rawId}`);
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

      {/* Spawning Cursor-Trail Image Container (desktop) */}
      <div ref={trailRef} className="svc-trail hidden md:block" aria-hidden="true" />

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
});
