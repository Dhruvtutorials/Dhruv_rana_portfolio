"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { BRAND } from "@/data/portfolio";
import { assetUrl } from "@/lib/assets";
import { SwapText } from "./SwapText";
import { soundEngine } from "@/lib/sound";

interface NavbarProps {
  activeSection: string;
  soundOn: boolean;
  onToggleSound: () => void;
  onReplayFilm: () => void;
  onNavigate: (id: string) => void;
}

const NAV_ITEMS = [
  { id: "work", label: "WORK", num: "04" },
  { id: "engineering", label: "ENGINEERING", num: "ENG" },
  { id: "services", label: "SERVICES", num: "06" },
  { id: "about", label: "ABOUT", num: "07" },
  { id: "contact", label: "CONTACT", num: "08" },
];

export function Navbar({
  activeSection,
  soundOn,
  onToggleSound,
  onReplayFilm,
  onNavigate,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuBgRef = useRef<HTMLDivElement>(null);
  const menuTlRef = useRef<gsap.core.Timeline | null>(null);

  // Auto-hide navbar on scroll down, show on scroll up or top pointer hover
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const html = document.documentElement;
      html.classList.toggle("past-top", y > 120);
      html.classList.toggle("past-bottom", y > 80);

      if (y > 160 && y > lastY + 8 && !menuOpen) {
        html.classList.add("nav-hidden");
      } else if (y < lastY - 6 || y < 120) {
        html.classList.remove("nav-hidden");
      }
      lastY = y;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.clientY < 110) {
        document.documentElement.classList.remove("nav-hidden");
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [menuOpen]);

  useEffect(() => {
    document.documentElement.classList.toggle("menu-open", menuOpen);

    const menuEl = menuRef.current;
    const bgEl = menuBgRef.current;
    if (!menuEl || !bgEl) return;

    if (!menuTlRef.current) {
      const links = menuEl.querySelectorAll(".menu-links li");
      const meta = menuEl.querySelectorAll(".menu-label, .menu-foot");
      menuTlRef.current = gsap
        .timeline({ paused: true, defaults: { force3D: true } })
        .fromTo(bgEl, { yPercent: -101 }, { yPercent: 0, duration: 0.8, ease: "power3.out" }, 0)
        .fromTo(
          links,
          { clipPath: "ellipse(30% 0% at 20% 0%)", y: 20 },
          {
            clipPath: "ellipse(150% 130% at 20% 0%)",
            y: 0,
            duration: 0.6,
            ease: "back.out(1.2)",
            stagger: 0.08,
          },
          0.35
        )
        .fromTo(meta, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power1.out" }, 0.45);
    }

    const tl = menuTlRef.current;
    if (menuOpen) {
      menuEl.hidden = false;
      tl.eventCallback("onReverseComplete", null);
      tl.timeScale(1).play();
    } else if (tl.progress() > 0) {
      tl.eventCallback("onReverseComplete", () => {
        menuEl.hidden = true;
      });
      tl.timeScale(1.5).reverse();
    } else {
      menuEl.hidden = true;
    }
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && menuOpen) setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const handleLinkClick = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    soundEngine.playTick(580, 0.03);
    setMenuOpen(false);
    onNavigate(id);
  };

  return (
    <>
      <header id="nav">
        <a
          href="#identity"
          className="nav-mark shrink-0"
          onClick={(e) => handleLinkClick(e, "identity")}
          aria-label="Home"
        >
          <img
            src={assetUrl("/images/logo.png")}
            alt={BRAND.fullName}
            width={562}
            height={315}
            className="h-[34px] md:h-[clamp(34px,3vw,48px)] w-auto block transition-transform duration-300 hover:scale-[1.03]"
          />
        </a>

        <div className="nav-right">
          <nav className="nav-links" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="nav-link swap-trigger"
                aria-current={activeSection === item.id ? "true" : undefined}
                onClick={(e) => handleLinkClick(e, item.id)}
              >
                <SwapText text={item.label} />
              </a>
            ))}
          </nav>

          <div className="nav-tools">
            <button
              type="button"
              className="nav-tool-btn js-film js-film-nav"
              onClick={() => {
                soundEngine.playTick(680, 0.04);
                onReplayFilm();
              }}
            >
              <span aria-hidden="true">▶</span>
              <span>FILM</span>
            </button>

            <button
              type="button"
              className="nav-tool-btn"
              aria-pressed={soundOn}
              onClick={onToggleSound}
            >
              <span className="hs-bars" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
              <span>{soundOn ? "SOUND ON" : "SOUND OFF"}</span>
            </button>

            <button
              type="button"
              className="nav-menu-btn"
              aria-expanded={menuOpen}
              onClick={() => {
                soundEngine.playTick(520, 0.03);
                setMenuOpen((v) => !v);
              }}
            >
              <span>{menuOpen ? "CLOSE" : "MENU"}</span>
              <span className="relative inline-flex flex-col justify-center gap-[5px] w-4 h-3">
                <span
                  className={`block h-[1.5px] w-full bg-current transition-transform duration-300 ${
                    menuOpen ? "translate-y-[3.2px] rotate-45" : ""
                  }`}
                />
                <span
                  className={`block h-[1.5px] w-full bg-current transition-transform duration-300 ${
                    menuOpen ? "-translate-y-[3.2px] -rotate-45" : ""
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Drawer (diegogomes.nl ellipse clip-path stagger) */}
      <div
        ref={menuRef}
        hidden
        className="fixed inset-0 z-[65] text-[#EDECF1] md:hidden overflow-hidden"
      >
        <div
          ref={menuBgRef}
          className="menu-bg absolute inset-0 bg-[#0C0815]"
          aria-hidden="true"
        />
        <div className="relative z-10 h-full flex flex-col justify-between px-4 pt-24 pb-20">
          <div>
            <div className="menu-label mono text-[#A4A2A9] mb-6">INDEX</div>
            <ul className="menu-links list-none m-0 p-0 flex flex-col border-t border-white/15">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={(e) => handleLinkClick(e, item.id)}
                    className="flex items-baseline justify-between py-4 border-b border-white/15 active:text-[#B4A1FB]"
                  >
                    <span className="font-display font-black uppercase text-[11vw] leading-[0.88] tracking-[-0.04em]">
                      {item.label}
                    </span>
                    <span className="mono text-[#A4A2A9]">{item.num}</span>
                  </a>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onReplayFilm();
                  }}
                  className="w-full flex items-baseline justify-between py-4 border-b border-white/15 text-[#B4A1FB] text-left"
                >
                  <span className="font-display font-black uppercase text-[8.5vw] leading-[0.9] tracking-[-0.03em]">
                    WATCH THE FILM
                  </span>
                  <span className="mono">01</span>
                </button>
              </li>
            </ul>
          </div>

          <div className="menu-foot flex flex-col gap-3">
            <a href={`mailto:${BRAND.email}`} className="mono text-[#EDECF1]">
              {BRAND.email}
            </a>
            <div className="flex items-center gap-6 mono text-[#A4A2A9]">
              {BRAND.socials.slice(0, 4).map((s) => (
                <a key={s.key} href={s.href} target="_blank" rel="noreferrer">
                  {s.key}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
