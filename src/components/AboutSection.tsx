"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ABOUT_DISCIPLINES,
  ABOUT_LOOP_ITEMS,
  ABOUT_TOOLS,
  BRAND,
  EDUCATION,
  EXPERIENCE,
} from "@/data/portfolio";
import { assetUrl } from "@/lib/assets";

gsap.registerPlugin(ScrollTrigger);

export const AboutSection = React.memo(function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [loopIdx, setLoopIdx] = useState(0);
  const [dims, setDims] = useState("478 × 598");

  useEffect(() => {
    const id = window.setInterval(() => {
      setLoopIdx((v) => (v + 1) % ABOUT_LOOP_ITEMS.length);
    }, 2000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const updateDims = () => {
      if (!frameRef.current) return;
      const r = frameRef.current.getBoundingClientRect();
      setDims(`${Math.round(r.width)} × ${Math.round(r.height)}`);
    };
    updateDims();
    window.addEventListener("resize", updateDims);
    return () => window.removeEventListener("resize", updateDims);
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".about-fig-img", {
        clipPath: "inset(100% 0% 0% 0%)",
        duration: 1.1,
        ease: "power4.out",
        scrollTrigger: {
          trigger: ".about-fig",
          start: "top 80%",
          once: true,
        },
      });

      gsap.from(".about-word", {
        opacity: 0,
        filter: "blur(8px)",
        y: 12,
        duration: 0.6,
        stagger: 0.035,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".about-lede",
          start: "top 82%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const ledeWords =
    `Hi, I'm ${BRAND.firstName}. A WordPress & Shopify Full-Stack Developer and MCA student at LJ University building live client storefronts and scalable Python, Django, PHP & MySQL systems.`.split(
      " "
    );

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative z-20 bg-[#0C0815] text-[#EDECF1] px-[var(--m)] py-24 md:py-[16vh] border-t border-[var(--line)]"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-y-12 md:gap-x-[1.2vw] items-start">
        {/* Right Column on Desktop (Portrait) — appears first on mobile */}
        <div className="md:col-span-5 md:col-start-8 md:order-2 flex flex-col">
          <div className="hidden md:block text-right font-display font-light text-[clamp(14px,1.15vw,22px)] text-[#A4A2A9] mb-4">
            {BRAND.location}
          </div>

          <div
            ref={frameRef}
            data-cursor-label={BRAND.cursorHandle}
            className="about-fig group relative w-full aspect-[4/5] border border-[#EDECF1]/90 overflow-visible"
          >
            {/* 4 Lavender Corner Handles */}
            <span className="hd absolute -top-[4px] -left-[4px] w-[8px] h-[8px] bg-[#EDECF1] border border-[#B4A1FB] z-20" />
            <span className="hd absolute -top-[4px] -right-[4px] w-[8px] h-[8px] bg-[#EDECF1] border border-[#B4A1FB] z-20" />
            <span className="hd absolute -bottom-[4px] -left-[4px] w-[8px] h-[8px] bg-[#EDECF1] border border-[#B4A1FB] z-20" />
            <span className="hd absolute -bottom-[4px] -right-[4px] w-[8px] h-[8px] bg-[#EDECF1] border border-[#B4A1FB] z-20" />

            {/* Top-left Portrait Tag */}
            <span className="absolute -top-6 left-0 px-2 py-0.5 bg-[#EDECF1] text-[#0B0911] font-mono text-[10px] uppercase tracking-[0.08em] z-20">
              {BRAND.fullName} / Portrait
            </span>

            {/* Bottom-center live dimension pill */}
            <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-[#EDECF1] text-[#0B0911] font-mono text-[10px] tracking-[0.08em] z-20">
              {dims}
            </span>

            <div className="w-full h-full overflow-hidden bg-[#140C23]">
              <img
                src={assetUrl("/images/about-portrait.jpg")}
                alt={`${BRAND.fullName} editorial portrait`}
                loading="lazy"
                decoding="async"
                className="about-fig-img w-full h-full object-cover object-[center_35%] grayscale contrast-110 transition-[filter,transform] duration-500 ease-out group-hover:grayscale-0 group-hover:contrast-100 group-hover:scale-[1.02]"
              />
            </div>
          </div>
        </div>

        {/* Left Column (Copy + Experience + Disciplines + Tools) */}
        <div className="about-copy md:col-span-6 md:order-1">
          <div className="flex items-center justify-between mb-8">
            <div className="eyebrow">
              <span className="eyebrow-box">07</span>
              <span>ABOUT</span>
            </div>
            <span className="md:hidden font-display font-light text-sm text-[#A4A2A9]">
              {BRAND.location}
            </span>
          </div>

          <h2 className="about-lede font-display font-bold text-[clamp(24px,2.5vw,48px)] leading-[1.08] tracking-[-0.025em] mb-8">
            {ledeWords.map((w, i) => (
              <span key={`${w}-${i}`} className="about-word inline-block mr-[0.26em]">
                {w}
              </span>
            ))}
          </h2>

          {/* Slot-Machine Loop ("I MAKE ...") */}
          <div className="about-loop flex flex-wrap items-center gap-4 mb-10">
            <span className="mono text-[#A4A2A9]">I MAKE</span>
            <span className="relative px-3.5 py-1.5 font-display font-bold text-lg md:text-2xl text-[#B4A1FB]">
              <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#B4A1FB]" />
              <span className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#B4A1FB]" />
              <span className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[#B4A1FB]" />
              <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#B4A1FB]" />
              {ABOUT_LOOP_ITEMS[loopIdx]}
            </span>
          </div>

          {/* Editorial Body with <mark> white pill highlights */}
          <div className="about-body space-y-5 text-[var(--fg-2)] text-[length:var(--t-body)] leading-[1.6] max-w-[54ch] mb-14">
            <p className="m-0">
              Currently working as a WordPress &amp; Shopify Developer at{" "}
              <mark className="bg-[#EDECF1] text-[#0B0911] px-1.5 py-0.5 font-medium">
                Badiya Brand in Surat
              </mark>
              , I build and maintain commercial client websites, Elementor themes, WooCommerce
              architectures, and custom Shopify Liquid storefronts end to end.
            </p>
            <p className="m-0">
              Alongside CMS and e-commerce builds, I engineer full-stack and blockchain software in{" "}
              <mark className="bg-[#EDECF1] text-[#0B0911] px-1.5 py-0.5 font-medium">
                Python (Django), PHP, and MySQL
              </mark>{" "}
              with indexed queries (~40% latency cuts), input sanitization, and Core Web Vitals
              optimization.
            </p>
            <p className="m-0">
              Clean, maintainable code, fast-loading pages, and getting the small details right —{" "}
              <mark className="bg-[#EDECF1] text-[#0B0911] px-1.5 py-0.5 font-medium">
                30+ commercial client launches &amp; production engineering systems.
              </mark>
            </p>
          </div>

          {/* 2-Column Metadata */}
          <div className="about-cols grid grid-cols-1 md:grid-cols-2 gap-10 pt-10 border-t border-[var(--line)]">
            {/* Left: Experience Timeline */}
            <div>
              <div className="mono text-[#A4A2A9] mb-5">EXPERIENCE</div>
              <div className="space-y-4">
                {EXPERIENCE.map((item) => (
                  <div
                    key={`${item.period}-${item.org}`}
                    className="pb-3 border-b border-[var(--line-faint)]"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display font-bold text-[#EDECF1]">
                        {item.org}
                      </span>
                      <span className="mono text-[10.5px] text-[#B4A1FB]">
                        {item.period}
                      </span>
                    </div>
                    <div className="text-sm text-[#A4A2A9] mt-0.5">{item.role}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Disciplines + Interactive Tools */}
            <div className="space-y-8">
              <div>
                <div className="mono text-[#A4A2A9] mb-4">DISCIPLINES</div>
                <div className="flex flex-wrap gap-2">
                  {ABOUT_DISCIPLINES.map((d) => (
                    <span
                      key={d}
                      className="px-2.5 py-1 border border-[var(--line)] font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#EDECF1]/85"
                    >
                      {d}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="mono text-[#A4A2A9] mb-4">TOOLS</div>
                <div className="flex flex-wrap gap-2">
                  {ABOUT_TOOLS.map((t) => (
                    <span
                      key={t}
                      data-cursor-box="true"
                      className="px-2.5 py-1 border border-[var(--line)] font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#EDECF1]/80 hover:bg-[#EDECF1] hover:text-[#0B0911] hover:border-[#EDECF1] transition-colors cursor-default"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Education */}
      <div
        id="education"
        className="pt-16 mt-16 border-t border-[var(--line)]"
      >
        <div className="flex items-center justify-between gap-2 mb-6">
          <span className="mono text-[#A4A2A9]">EDUCATION</span>
          <span className="mono text-[10px] text-[#B4A1FB]">MCA · BCA</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {EDUCATION.map((edu) => (
            <div
              key={edu.degree}
              className="border border-[var(--line)] bg-[#110C1D]/60 p-6"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-display font-bold text-lg text-[#EDECF1]">
                  {edu.degree}
                </span>
                <span className="mono text-[10.5px] text-[#B4A1FB] shrink-0">
                  {edu.period}
                </span>
              </div>
              <div className="text-sm text-[#EDECF1]/85 mt-1">
                {edu.institution} · <span className="text-[#A4A2A9]">{edu.location}</span>
              </div>
              <p className="text-xs text-[#A4A2A9] leading-[1.6] mt-2.5 mb-0">
                {edu.details}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});
