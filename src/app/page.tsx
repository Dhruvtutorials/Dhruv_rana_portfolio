"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ALL_WORK_PROJECTS, ProjectItem } from "@/data/portfolio";
import { soundEngine } from "@/lib/sound";
import { HudChrome } from "@/components/HudChrome";
import { Navbar } from "@/components/Navbar";
import { CinematicIntro } from "@/components/CinematicIntro";
import { WebGLStage } from "@/components/WebGLStage";
import { HeroIdentity } from "@/components/HeroIdentity";
import { SelectedWork } from "@/components/SelectedWork";
import { EngineeringSection } from "@/components/EngineeringSection";
import { CaseStudyModal } from "@/components/CaseStudyModal";
import { ManifestoSection } from "@/components/ManifestoSection";
import { ServicesSection } from "@/components/ServicesSection";
import { AboutSection } from "@/components/AboutSection";
import { ContactFooter } from "@/components/ContactFooter";

gsap.registerPlugin(ScrollTrigger);

export default function HomePage() {
  const lenisRef = useRef<Lenis | null>(null);
  const identityRef = useRef<HTMLElement | null>(null);
  const stairsRef = useRef<HTMLDivElement | null>(null);
  const jumpingRef = useRef(false);
  const disciplineProgressRef = useRef(0);

  const [introVisible, setIntroVisible] = useState(true);
  const [introProgress, setIntroProgress] = useState(0);
  const [introChapterIdx, setIntroChapterIdx] = useState(0);

  const [soundOn, setSoundOn] = useState(false);
  const [activeChapterIndex, setActiveChapterIndex] = useState(1);
  const [activeSection, setActiveSection] = useState("identity");
  const [heroVisible, setHeroVisible] = useState(true);
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [glitchCount, setGlitchCount] = useState(0);

  // Sync React sound state + restore preference + global M mute hotkey
  useEffect(() => {
    const unsub = soundEngine.subscribe(setSoundOn);
    soundEngine.restore();

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.key !== "m" && e.key !== "M") || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
      soundEngine.toggle();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      unsub();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // Notify SoundEngine on chapter transitions for harmonic chord crossfade
  useEffect(() => {
    if (!introVisible) {
      soundEngine.chapter(activeChapterIndex + 1);
    }
  }, [activeChapterIndex, introVisible]);

  // Initialize Lenis smooth scroll + GSAP ScrollTrigger sync + scroll wind audio
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
    });
    lenisRef.current = lenis;
    document.documentElement.classList.add("lenis");

    lenis.on("scroll", ScrollTrigger.update);

    const raf = (time: number) => {
      lenis.raf(time * 1000);
      const vel = (lenis as unknown as { velocity?: number }).velocity ?? 0;
      soundEngine.scroll(Math.abs(vel) * 60);
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      document.documentElement.classList.remove("lenis");
    };
  }, []);

  // Open project if URL hash matches any project id on mount
  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    const found = ALL_WORK_PROJECTS.find((p) => p.id === hash);
    if (found) {
      setIntroVisible(false);
      setActiveProject(found);
    }
  }, []);

  // Discrete chapter/section tracking (no per-pixel React setState on scroll)
  useEffect(() => {
    let rafId = 0;

    const measure = () => {
      rafId = 0;
      const idEl = identityRef.current;
      let dp = 0;
      if (idEl) {
        const rect = idEl.getBoundingClientRect();
        const run = Math.max(1, rect.height - window.innerHeight);
        dp = Math.max(0, Math.min(1, -rect.top / run));
        disciplineProgressRef.current = dp;
        const nextHeroVis = rect.bottom > 0;
        setHeroVisible((prev) => (prev === nextHeroVis ? prev : nextHeroVis));
      }

      const workEl = document.getElementById("work");
      const engEl = document.getElementById("engineering");
      const mfEl = document.getElementById("manifesto");
      const svcEl = document.getElementById("services");
      const abtEl = document.getElementById("about");
      const cntEl = document.getElementById("contact");

      const mid = window.innerHeight * 0.42;
      let nextCh = 1;
      let nextSec = "identity";

      if (cntEl && cntEl.getBoundingClientRect().top <= mid) {
        nextCh = 7;
        nextSec = "contact";
      } else if (abtEl && abtEl.getBoundingClientRect().top <= mid) {
        nextCh = 6;
        nextSec = "about";
      } else if (svcEl && svcEl.getBoundingClientRect().top <= mid) {
        nextCh = 5;
        nextSec = "services";
      } else if (mfEl && mfEl.getBoundingClientRect().top <= mid) {
        nextCh = 4;
        nextSec = "manifesto";
      } else if (engEl && engEl.getBoundingClientRect().top <= mid) {
        nextCh = 3;
        nextSec = "engineering";
      } else if (workEl && workEl.getBoundingClientRect().top <= mid) {
        nextCh = 3;
        nextSec = "work";
      } else if (dp >= 0.64) {
        nextCh = 2;
        nextSec = "identity";
      }

      setActiveChapterIndex((prev) => (prev === nextCh ? prev : nextCh));
      setActiveSection((prev) => (prev === nextSec ? prev : nextSec));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(measure);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    measure();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const handleToggleSound = useCallback(() => {
    soundEngine.toggle();
  }, []);

  const handleNavigate = useCallback((id: string) => {
    const target = document.getElementById(id);
    if (!target) return;

    const targetY = target.getBoundingClientRect().top + window.scrollY;
    const isLongJump = Math.abs(targetY - window.scrollY) > window.innerHeight * 2.2;
    const stairsEl = stairsRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!isLongJump || !stairsEl || reduced) {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(target, { duration: 1.5, easing: (x) => 1 - Math.pow(1 - x, 4) });
      } else {
        target.scrollIntoView({ behavior: "smooth" });
      }
      return;
    }

    if (jumpingRef.current) return;
    jumpingRef.current = true;
    const bars = Array.from(stairsEl.children) as HTMLElement[];
    stairsEl.style.visibility = "visible";

    gsap
      .timeline({
        onComplete: () => {
          stairsEl.style.visibility = "hidden";
          jumpingRef.current = false;
        },
      })
      .fromTo(
        bars,
        { scaleY: 0, transformOrigin: "50% 100%" },
        { scaleY: 1, duration: 0.42, ease: "power3.in", stagger: 0.03 }
      )
      .add(() => {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(targetY, { immediate: true, force: true });
        } else {
          window.scrollTo(0, targetY);
        }
        ScrollTrigger.update();
        document.documentElement.classList.remove("nav-hidden");
      })
      .to({}, { duration: 0.12 })
      .to(bars, {
        scaleY: 0,
        transformOrigin: "50% 0%",
        duration: 0.6,
        ease: "expo.out",
        stagger: 0.03,
      });
  }, []);

  const handleCloseProject = useCallback(() => {
    setActiveProject(null);
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const handleWatchFilm = useCallback(() => {
    setIntroProgress(0);
    setIntroChapterIdx(0);
    setIntroVisible(true);
  }, []);

  const handleSeeWork = useCallback(() => {
    handleNavigate("work");
  }, [handleNavigate]);

  const handleConnect = useCallback(() => {
    handleNavigate("contact");
  }, [handleNavigate]);

  const handleTitleHover = useCallback(() => {
    setGlitchCount((c) => c + 1);
  }, []);

  const handleOpenProject = useCallback((p: ProjectItem) => {
    setActiveProject(p);
  }, []);

  const handleBackToTop = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 1.4 });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  return (
    <main className="relative min-h-screen bg-[#0C0815] text-[#EDECF1]">
      {/* Fixed 3D Three.js Stage */}
      <WebGLStage
        disciplineProgressRef={disciplineProgressRef}
        heroVisible={heroVisible && !introVisible}
        introVisible={introVisible}
        glitchTrigger={glitchCount}
      />

      {/* Persistent Viewport HUD Chrome + Custom Figma Cursor */}
      <HudChrome
        activeChapterIndex={introVisible ? introChapterIdx : activeChapterIndex}
        introActive={introVisible}
        introProgress={introProgress}
      />

      {/* Fixed Top Navigation + Mobile Menu Drawer */}
      {!introVisible && (
        <Navbar
          activeSection={activeSection}
          soundOn={soundOn}
          onToggleSound={handleToggleSound}
          onReplayFilm={handleWatchFilm}
          onNavigate={handleNavigate}
        />
      )}

      {/* 02. Cinematic Intro / Brand Film */}
      <CinematicIntro
        visible={introVisible}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
        onProgress={(p, chIdx) => {
          setIntroProgress(p);
          setIntroChapterIdx(chIdx);
        }}
        onComplete={() => setIntroVisible(false)}
      />

      {/* 03. Main Hero & 04. Discipline */}
      <HeroIdentity
        sectionRef={identityRef}
        onWatchFilm={handleWatchFilm}
        onSeeWork={handleSeeWork}
        onConnect={handleConnect}
        onTitleHover={handleTitleHover}
      />

      {/* 05. Selected Work / Sticky Stacked Portfolio */}
      <SelectedWork onOpenProject={handleOpenProject} />

      {/* 05B. Engineering Portfolio (AutoSpot Car Rental & VoteChain) */}
      <EngineeringSection />

      {/* 06. Manifesto */}
      <ManifestoSection />

      {/* 07. Services & 08. Tools / Stack Ticker */}
      <ServicesSection />

      {/* 09. About Section */}
      <AboutSection />

      {/* 10. Contact & 11. Footer */}
      <ContactFooter onBackToTop={handleBackToTop} />

      {/* Interactive Case Study Modal */}
      <CaseStudyModal
        project={activeProject}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
        onClose={handleCloseProject}
        onSelectProject={(p) => setActiveProject(p)}
      />

      {/* 10-column Stair Wipe Overlay for long section jumps */}
      <div ref={stairsRef} className="jump-stairs" aria-hidden="true">
        {Array.from({ length: 10 }, (_, idx) => (
          <i key={idx} />
        ))}
      </div>
    </main>
  );
}
