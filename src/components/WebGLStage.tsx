"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { BRAND, HERO_ORBIT_TOOLS } from "@/data/portfolio";
import { assetUrl } from "@/lib/assets";
import { soundEngine } from "@/lib/sound";

interface WebGLStageProps {
  disciplineProgress?: number;
  disciplineProgressRef?: React.RefObject<number>;
  heroVisible: boolean;
  introVisible?: boolean;
  glitchTrigger?: number;
}

const SCRAMBLE_POOL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function drawToolGlyph(ctx: CanvasRenderingContext2D, name: string, cx: number, cy: number) {
  ctx.save();
  ctx.strokeStyle = "#EDECF1";
  ctx.fillStyle = "#EDECF1";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const key = name.toLowerCase();
  if (key.includes("claude")) {
    // 10-ray starburst
    for (let a = 0; a < 10; a++) {
      const ang = (a / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 6, cy + Math.sin(ang) * 6);
      ctx.lineTo(cx + Math.cos(ang) * 28, cy + Math.sin(ang) * 28);
      ctx.stroke();
    }
  } else if (key.includes("figma")) {
    // Modular 5-circle Figma mark
    const r = 8.5;
    ctx.beginPath();
    ctx.arc(cx - r, cy - r * 2, r, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(cx + r, cy - r * 2, r, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx - r, cy, r, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(cx + r, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx - r, cy + r * 2, r, 0, Math.PI * 2);
    ctx.stroke();
  } else if (key.includes("framer")) {
    // Crisp Framer geometric prism
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy - 28);
    ctx.lineTo(cx + 20, cy - 28);
    ctx.lineTo(cx + 20, cy - 4);
    ctx.lineTo(cx - 20, cy - 4);
    ctx.lineTo(cx + 20, cy + 20);
    ctx.lineTo(cx, cy + 20);
    ctx.lineTo(cx, cy + 32);
    ctx.lineTo(cx - 20, cy + 12);
    ctx.closePath();
    ctx.fill();
  } else if (key.includes("webflow")) {
    ctx.font = "900 italic 62px Satoshi, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("W", cx, cy + 4);
  } else if (key.includes("adobe")) {
    // Stylized Adobe A prism
    ctx.beginPath();
    ctx.moveTo(cx, cy - 28);
    ctx.lineTo(cx + 26, cy + 26);
    ctx.lineTo(cx + 12, cy + 26);
    ctx.lineTo(cx + 5, cy + 10);
    ctx.lineTo(cx - 9, cy + 10);
    ctx.lineTo(cx, cy - 10);
    ctx.lineTo(cx - 14, cy + 26);
    ctx.lineTo(cx - 26, cy + 26);
    ctx.closePath();
    ctx.fill();
  } else if (key.includes("next")) {
    ctx.beginPath();
    ctx.arc(cx, cy, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = "900 32px Satoshi, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", cx, cy + 2);
  } else if (key.includes("wordpress")) {
    ctx.beginPath();
    ctx.arc(cx, cy, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = "700 30px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("W", cx, cy + 2);
  } else if (key.includes("shopify")) {
    // Minimal shopping bag + S
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy - 12);
    ctx.lineTo(cx + 20, cy - 12);
    ctx.lineTo(cx + 24, cy + 26);
    ctx.lineTo(cx - 24, cy + 26);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - 12, 10, Math.PI, 0);
    ctx.stroke();
    ctx.font = "900 22px Satoshi, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("S", cx, cy + 9);
  } else if (key.includes("midjourney")) {
    // Sailboat + horizon waves
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy - 26);
    ctx.lineTo(cx + 20, cy + 8);
    ctx.lineTo(cx - 2, cy + 8);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 16);
    ctx.lineTo(cx - 22, cy + 8);
    ctx.lineTo(cx - 10, cy + 8);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy + 18);
    ctx.quadraticCurveTo(cx - 13, cy + 26, cx, cy + 18);
    ctx.quadraticCurveTo(cx + 13, cy + 10, cx + 26, cy + 18);
    ctx.stroke();
  } else if (key.includes("gsap")) {
    // Dynamic motion curves / GSAP arc
    ctx.beginPath();
    ctx.arc(cx, cy, 24, Math.PI * 0.25, Math.PI * 1.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 4, cy);
    ctx.lineTo(cx + 24, cy);
    ctx.lineTo(cx + 16, cy - 9);
    ctx.stroke();
  } else if (key.includes("woo")) {
    // Speech bubble Woo
    ctx.beginPath();
    ctx.roundRect(cx - 28, cy - 18, 56, 34, 8);
    ctx.stroke();
    ctx.font = "900 18px Satoshi, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("WOO", cx, cy);
  } else if (key.includes("python")) {
    ctx.beginPath();
    ctx.roundRect(cx - 24, cy - 18, 48, 36, 10);
    ctx.stroke();
    ctx.font = "900 22px Satoshi, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PY", cx, cy + 1);
  } else if (key.includes("django")) {
    ctx.beginPath();
    ctx.arc(cx, cy, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = "900 24px Satoshi, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("dj", cx, cy);
  } else if (key.includes("php")) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 30, 19, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = "900 20px Satoshi, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PHP", cx, cy + 1);
  } else if (key.includes("mysql")) {
    ctx.beginPath();
    ctx.ellipse(cx, cy - 16, 22, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy - 16);
    ctx.lineTo(cx - 22, cy + 16);
    ctx.ellipse(cx, cy + 16, 22, 8, 0, Math.PI, 0, true);
    ctx.lineTo(cx + 22, cy - 16);
    ctx.stroke();
  } else if (key.includes("elementor")) {
    ctx.beginPath();
    ctx.arc(cx, cy, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillRect(cx - 12, cy - 13, 5, 26);
    ctx.fillRect(cx - 2, cy - 13, 14, 5);
    ctx.fillRect(cx - 2, cy - 2.5, 14, 5);
    ctx.fillRect(cx - 2, cy + 8, 14, 5);
  } else if (key.includes("git")) {
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 14, 6, 0, Math.PI * 2);
    ctx.arc(cx - 12, cy + 16, 6, 0, Math.PI * 2);
    ctx.arc(cx + 14, cy - 2, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 8);
    ctx.lineTo(cx - 12, cy + 10);
    ctx.moveTo(cx - 7, cy - 11);
    ctx.lineTo(cx + 9, cy - 4);
    ctx.stroke();
  } else {
    ctx.strokeRect(cx - 20, cy - 20, 40, 40);
    ctx.fillRect(cx - 5, cy - 5, 10, 10);
  }
  ctx.restore();
}

function buildToolCardAtlas(tools: typeof HERO_ORBIT_TOOLS) {
  const cols = 4;
  const rows = 3;
  const cell = 256;
  const canvas = document.createElement("canvas");
  canvas.width = cols * cell;
  canvas.height = rows * cell;
  const ctx = canvas.getContext("2d");

  const redraw = () => {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    tools.forEach((tool, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = col * cell;
      const y = row * cell;

      // Opaque #110E19 surface matching reference
      ctx.fillStyle = "#110E19";
      ctx.fillRect(x, y, cell, cell);

      // Subtle crisp outer border
      ctx.strokeStyle = "rgba(237, 236, 241, 0.22)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);

      // Top-right 9x9 lavender corner square
      ctx.fillStyle = "#B4A1FB";
      ctx.fillRect(x + cell - 25, y + 16, 9, 9);

      // Top-left FIG. XX label
      ctx.fillStyle = "rgba(237, 236, 241, 0.42)";
      ctx.font = '500 14px "JetBrains Mono", monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(tool.code, x + 18, y + 29);

      // Center crisp vector icon
      drawToolGlyph(ctx, tool.name, x + cell / 2, y + 114);

      // Tool name in bold Satoshi
      ctx.fillStyle = "#EDECF1";
      ctx.font = '900 24px "Satoshi", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(tool.name, x + cell / 2, y + 196);

      // Bottom-right T/XX index
      ctx.fillStyle = "rgba(237, 236, 241, 0.42)";
      ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.textAlign = "right";
      ctx.fillText(`T/${String(idx + 1).padStart(2, "0")}`, x + cell - 18, y + cell - 18);
    });
  };

  redraw();
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.flipY = false;
  return { tex, cols, rows, redraw };
}

function drawClippedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  baselineY: number,
  font: string,
  color: string,
  riseProgress: number,
  fontSize: number
) {
  if (riseProgress <= 0.01) return;
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const topClip = baselineY - fontSize * 1.15;
  const botClip = baselineY + fontSize * 0.25;
  ctx.beginPath();
  ctx.rect(0, topClip, ctx.canvas.width, botClip - topClip);
  ctx.clip();
  const offsetY = (1 - riseProgress) * fontSize * 1.1;
  ctx.fillText(text, x, baselineY + offsetY);
  ctx.restore();
}

function drawHeroTypographyCanvas(
  canvas: HTMLCanvasElement,
  w: number,
  h: number,
  dpr: number,
  displayName: string,
  heroFade: number,
  introShiftY: number,
  nextGenProgress: number,
  aiDesignerProgress: number
) {
  const cw = Math.max(2, Math.floor(w * dpr));
  const ch = Math.max(2, Math.floor(h * dpr));
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const isMobile = w <= 760;
  const frame = isMobile ? 10 : Math.min(40, Math.max(10, w * 0.0208));
  const margin = isMobile ? 16 : w * 0.05;

  // 1. Hero Phase ("I'M JANVI JAVIYA" + tagline)
  if (heroFade > 0.01) {
    ctx.save();
    ctx.globalAlpha = heroFade;
    ctx.translate(0, introShiftY);

    let nameFontSize = isMobile ? w * 0.125 : w * 0.098;
    let imFontSize = Math.min(44, Math.max(16, w * 0.024));
    const blockPadX = isMobile ? 10 : 22;
    const maxTextW = Math.max(160, w - margin * 2 - blockPadX * 2);

    ctx.font = `900 ${nameFontSize}px "Satoshi", sans-serif`;
    const canonicalW = ctx.measureText(BRAND.fullName).width;
    if (canonicalW > maxTextW && canonicalW > 0) {
      const ratio = maxTextW / canonicalW;
      nameFontSize *= ratio;
      imFontSize = Math.max(14, imFontSize * ratio);
    }

    ctx.font = `900 ${nameFontSize}px "Satoshi", sans-serif`;
    const nameMetrics = ctx.measureText(displayName);
    const nameWidth = nameMetrics.width;

    const blockLeft = (w - nameWidth) * 0.5;
    const centerY = h * 0.5;
    const nameBaselineY = centerY + nameFontSize * 0.34;
    const imBaselineY = nameBaselineY - nameFontSize * 0.84;

    if (!isMobile) {
      const bLeft = blockLeft - blockPadX;
      const bRight = blockLeft + nameWidth + blockPadX;
      const bTop = imBaselineY + 6;
      const bBottom = nameBaselineY + 24;
      const bLen = 14;

      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(bLeft, bTop + bLen);
      ctx.lineTo(bLeft, bTop);
      ctx.lineTo(bLeft + bLen, bTop);
      ctx.moveTo(bRight - bLen, bTop);
      ctx.lineTo(bRight, bTop);
      ctx.lineTo(bRight, bTop + bLen);
      ctx.moveTo(bLeft, bBottom - bLen);
      ctx.lineTo(bLeft, bBottom);
      ctx.lineTo(bLeft + bLen, bBottom);
      ctx.moveTo(bRight - bLen, bBottom);
      ctx.lineTo(bRight, bBottom);
      ctx.lineTo(bRight, bBottom - bLen);
      ctx.stroke();

    ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("[ 01 / WORDPRESS & SHOPIFY FULL-STACK DEVELOPER ]", blockLeft, bBottom + 18);
  }

  // "I'M"
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `900 ${imFontSize}px "Satoshi", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("I'M", blockLeft, imBaselineY);

  // "JANVI JAVIYA"
  ctx.font = `900 ${nameFontSize}px "Satoshi", sans-serif`;
  ctx.fillText(displayName, blockLeft, nameBaselineY);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = heroFade;
  const introSize = isMobile
    ? Math.min(17, Math.max(13, w * 0.038))
    : Math.min(26, Math.max(14.5, w * 0.0145));
  const introBottom = frame + (isMobile ? 132 : 56);
  const lineHeight = introSize * 1.24;
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `600 ${introSize}px "Satoshi", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  const lines = isMobile
    ? ["I BUILD DIGITAL EXPERIENCES.", "ENGINEERED FOR PERFORMANCE."]
    : ["I BUILD DIGITAL EXPERIENCES.", "ENGINEERED FOR PERFORMANCE."];

    lines.forEach((line, i) => {
      const y = h - introBottom - (lines.length - 1 - i) * lineHeight;
      ctx.fillText(line, margin, y);
    });
    ctx.restore();
  }

  // 2. Scroll Phase ("THE ART OF / DEVELOPMENT." with lavender square period)
  if (nextGenProgress > 0.01) {
    let ngSize = isMobile ? w * 0.13 : w * 0.11;
    ctx.font = `900 ${ngSize}px "Satoshi", sans-serif`;
    const ngW = ctx.measureText("THE ART OF").width;
    const crW = ctx.measureText("DEVELOPMENT").width;
    const maxNgW = isMobile ? w * 0.86 : w * 0.68;
    const maxCrW = isMobile ? w * 0.80 : w * 0.65;
    const scaleFit = Math.min(1, maxNgW / Math.max(1, ngW), maxCrW / Math.max(1, crW));
    ngSize *= scaleFit;

    const ngFont = `900 ${ngSize}px "Satoshi", sans-serif`;
    const x1 = isMobile ? margin : w * 0.032;
    const x2 = isMobile ? margin : w * 0.115;
    const y1 = isMobile ? h * 0.34 : h * 0.43;
    const y2 = y1 + ngSize * 0.84;

    drawClippedLine(ctx, "THE ART OF", x1, y1, ngFont, "#FFFFFF", nextGenProgress, ngSize);
    drawClippedLine(ctx, "DEVELOPMENT", x2, y2, ngFont, "#FFFFFF", nextGenProgress, ngSize);

    // Solid lavender square period
    if (nextGenProgress > 0.2) {
      ctx.save();
      ctx.font = ngFont;
      const crWidth = ctx.measureText("DEVELOPMENT").width;
      const dotSize = Math.max(10, ngSize * 0.175);
      const dotX = x2 + crWidth + dotSize * 0.26;
      const dotY = y2 - dotSize + (1 - nextGenProgress) * ngSize * 1.1;
      const topClip = y2 - ngSize * 1.15;
      const botClip = y2 + ngSize * 0.25;
      ctx.beginPath();
      ctx.rect(0, topClip, w, botClip - topClip);
      ctx.clip();
      ctx.fillStyle = "#B4A1FB";
      ctx.fillRect(dotX, dotY, dotSize, dotSize);
      ctx.restore();
    }
  }

  // 3. Discipline Phase ("WEB DEVELOPER" inverted cleanly across centered dark silhouette)
  if (aiDesignerProgress > 0.01) {
    let aiSize = isMobile ? w * 0.14 : w * 0.125;
    ctx.font = `900 ${aiSize}px "Satoshi", sans-serif`;
    const aiW = ctx.measureText("WEB DEVELOPER").width;
    const maxAiW = w * 0.86;
    if (aiW > maxAiW && aiW > 0) {
      aiSize *= maxAiW / aiW;
    }
    const aiFont = `900 ${aiSize}px "Satoshi", sans-serif`;
    ctx.font = aiFont;
    const finalW = ctx.measureText("WEB DEVELOPER").width;
    const aiX = (w - finalW) * 0.5;
    const aiY = h * 0.58 + aiSize * 0.22;
    drawClippedLine(ctx, "WEB DEVELOPER", aiX, aiY, aiFont, "#FFFFFF", aiDesignerProgress, aiSize);
  }

  ctx.restore();
}

export const WebGLStage = React.memo(function WebGLStage({
  disciplineProgress = 0,
  disciplineProgressRef,
  heroVisible,
  introVisible = false,
  glitchTrigger = 0,
}: WebGLStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(disciplineProgress);
  const visibleRef = useRef(heroVisible);
  const introVisibleRef = useRef(introVisible);
  const glitchEndRef = useRef(0);
  const scrambleStartRef = useRef(0);
  const wakeLoopRef = useRef<(() => void) | null>(null);

  if (disciplineProgressRef) {
    progressRef.current = disciplineProgressRef.current;
  } else {
    progressRef.current = disciplineProgress;
  }
  visibleRef.current = heroVisible;

  useEffect(() => {
    if (heroVisible) {
      wakeLoopRef.current?.();
    }
  }, [heroVisible]);

  // Trigger scramble + brief glitch when intro closes
  useEffect(() => {
    if (introVisibleRef.current && !introVisible) {
      scrambleStartRef.current = performance.now();
      glitchEndRef.current = performance.now() + 220;
    }
    introVisibleRef.current = introVisible;
  }, [introVisible]);

  // Trigger brief band glitch when hovering hero title
  useEffect(() => {
    if (glitchTrigger > 0) {
      glitchEndRef.current = performance.now() + 160;
      soundEngine.ui("glitch", 0.5);
    }
  }, [glitchTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    let currentDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);

    // 3D Scene (Silhouette + Orbiting Tool Cards)
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / window.innerHeight,
      0.1,
      60
    );
    camera.position.set(0, 0.1, 7.2);

    // Render targets: Color scene (with WebGL2 MSAA) + Silhouette-vs-Card occlusion mask
    let rtW = Math.max(2, Math.floor(window.innerWidth * currentDpr));
    let rtH = Math.max(2, Math.floor(window.innerHeight * currentDpr));
    const isWebGL2 = renderer.capabilities.isWebGL2;
    const rtScene = new THREE.WebGLRenderTarget(rtW, rtH, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      samples: isWebGL2 ? 2 : 0,
    });
    const rtMask = new THREE.WebGLRenderTarget(rtW, rtH, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });

    // Load SDF silhouette texture
    const texLoader = new THREE.TextureLoader();
    const silTex = texLoader.load(assetUrl("/images/hero-sil-sdf.png"));
    silTex.minFilter = THREE.LinearFilter;
    silTex.magFilter = THREE.LinearFilter;

    // Silhouette plane (z = 0) with SDF shader + mask mode
    const silUniforms = {
      uMap: { value: silTex },
      uSoft: { value: 0.016 },
      uWipe: { value: 0.0 },
      uScroll: { value: 0.0 },
      uMaskPass: { value: 0.0 },
    };

    const silMat = new THREE.ShaderMaterial({
      uniforms: silUniforms,
      transparent: true,
      depthTest: true,
      depthWrite: true,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uSoft;
        uniform float uWipe;
        uniform float uScroll;
        uniform float uMaskPass;
        varying vec2 vUv;

        void main() {
          // Remap extended bottom torso geometry (vUv.y < 0.23 is below original 5.55 bottom)
          float origY = (vUv.y - 0.229) / 0.771;
          vec2 uv = vec2(vUv.x, max(origY, 0.004));
          // Extend shoulder width smoothly downward so torso never clips in a box
          float extraDown = max(0.0, -origY);
          float slope = smoothstep(0.32, 0.0, uv.y) * (uScroll * 0.08 + extraDown * 0.45);
          uv.x = 0.5 + (uv.x - 0.5) / (1.0 + slope);

          float d = texture2D(uMap, clamp(uv, 0.0, 1.0)).r;
          float a = smoothstep(0.5 - uSoft, 0.5 + uSoft, d);
          if (a < 0.02) discard;

          if (uMaskPass > 0.5) {
            gl_FragColor = vec4(1.0, 1.0, 1.0, a);
            return;
          }

          vec3 lightSil = vec3(0.910, 0.902, 0.941); // #E8E6F0
          vec3 darkSil  = vec3(0.043, 0.035, 0.067); // #0B0911
          vec3 col = mix(lightSil, darkSil, uWipe);
          gl_FragColor = vec4(col, a);
        }
      `,
    });

    // Extended silhouette geometry (5.55 width, 7.2 height shifted down so shoulders never show a bottom edge)
    const silGeo = new THREE.PlaneGeometry(5.55, 7.2);
    silGeo.translate(0, -0.825, 0);
    const silMesh = new THREE.Mesh(silGeo, silMat);
    silMesh.position.set(0, -0.35, 0);
    silMesh.renderOrder = 2;
    scene.add(silMesh);

    // Build 11 opaque 3D tool cards + ghost echoes
    const atlas = buildToolCardAtlas(HERO_ORBIT_TOOLS);
    const cardGeo = new THREE.PlaneGeometry(0.72, 0.72);

    interface CardEntry {
      mesh: THREE.Mesh;
      ghost1: THREE.Mesh;
      ghost2: THREE.Mesh;
      baseAngle: number;
      hoverScale: number;
      spinTarget: number;
      spinCurrent: number;
      mat: THREE.ShaderMaterial;
      g1Mat: THREE.MeshBasicMaterial;
      g2Mat: THREE.MeshBasicMaterial;
    }

    const cardsGroup = new THREE.Group();
    cardsGroup.rotation.set(0.24, 0.0, 0.2);
    scene.add(cardsGroup);

    const cardEntries: CardEntry[] = [];
    const totalCards = HERO_ORBIT_TOOLS.length;

    HERO_ORBIT_TOOLS.forEach((_, idx) => {
      const col = idx % atlas.cols;
      const row = Math.floor(idx / atlas.cols);
      const uvOffset = new THREE.Vector2(col / atlas.cols, row / atlas.rows);
      const uvScale = new THREE.Vector2(1 / atlas.cols, 1 / atlas.rows);

      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthTest: true,
        depthWrite: true,
        side: THREE.DoubleSide,
        uniforms: {
          uAtlas: { value: atlas.tex },
          uOffset: { value: uvOffset },
          uScale: { value: uvScale },
          uOpacity: { value: 1.0 },
          uCut: { value: 0.86 },
          uRes: { value: new THREE.Vector2(rtW, rtH) },
          uMaskPass: { value: 0.0 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uAtlas;
          uniform vec2 uOffset;
          uniform vec2 uScale;
          uniform float uOpacity;
          uniform float uCut;
          uniform vec2 uRes;
          uniform float uMaskPass;
          varying vec2 vUv;

          float bayer4(vec2 p) {
            int x = int(mod(p.x, 4.0));
            int y = int(mod(p.y, 4.0));
            int index = x + y * 4;
            if (index == 0) return 0.0 / 16.0;
            if (index == 1) return 8.0 / 16.0;
            if (index == 2) return 2.0 / 16.0;
            if (index == 3) return 10.0 / 16.0;
            if (index == 4) return 12.0 / 16.0;
            if (index == 5) return 4.0 / 16.0;
            if (index == 6) return 14.0 / 16.0;
            if (index == 7) return 6.0 / 16.0;
            if (index == 8) return 3.0 / 16.0;
            if (index == 9) return 11.0 / 16.0;
            if (index == 10) return 1.0 / 16.0;
            if (index == 11) return 9.0 / 16.0;
            if (index == 12) return 15.0 / 16.0;
            if (index == 13) return 7.0 / 16.0;
            if (index == 14) return 13.0 / 16.0;
            return 5.0 / 16.0;
          }

          void main() {
            float screenY = gl_FragCoord.y / uRes.y;
            float fade = 1.0 - smoothstep(uCut - 0.07, uCut + 0.01, screenY);
            if (fade * uOpacity < bayer4(gl_FragCoord.xy) + 0.04) discard;

            if (uMaskPass > 0.5) {
              // Occlude silhouette mask where front/opaque card covers it
              gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
              return;
            }

            vec2 atlasUv = uOffset + vec2(vUv.x, 1.0 - vUv.y) * uScale;
            vec4 texel = texture2D(uAtlas, atlasUv);
            gl_FragColor = vec4(texel.rgb, texel.a * uOpacity);
          }
        `,
      });

      const mesh = new THREE.Mesh(cardGeo, mat);
      mesh.renderOrder = 3;
      mesh.userData = { cardIndex: idx };

      const g1Mat = new THREE.MeshBasicMaterial({
        color: 0x110e19,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const g2Mat = new THREE.MeshBasicMaterial({
        color: 0x110e19,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const ghost1 = new THREE.Mesh(cardGeo, g1Mat);
      const ghost2 = new THREE.Mesh(cardGeo, g2Mat);
      ghost1.visible = false;
      ghost2.visible = false;

      cardsGroup.add(mesh);
      cardsGroup.add(ghost1);
      cardsGroup.add(ghost2);

      cardEntries.push({
        mesh,
        ghost1,
        ghost2,
        baseAngle: (idx / totalCards) * Math.PI * 2,
        hoverScale: 1,
        spinTarget: 0,
        spinCurrent: 0,
        mat,
        g1Mat,
        g2Mat,
      });
    });

    // Typography 2D canvas + texture (disable mipmaps and reallocate GPU texture on resize)
    const typeCanvas = document.createElement("canvas");
    const makeTypeTex = () => {
      const tex = new THREE.CanvasTexture(typeCanvas);
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      return tex;
    };
    let typeTex = makeTypeTex();

    let lastTypeKey = "";
    const syncTypeCanvas = (
      displayName: string,
      heroFade: number,
      introShiftY: number,
      nextGenProgress: number,
      aiDesignerProgress: number
    ) => {
      const key = `${window.innerWidth}x${window.innerHeight}|${currentDpr}|${displayName}|${heroFade.toFixed(
        3
      )}|${introShiftY.toFixed(1)}|${nextGenProgress.toFixed(3)}|${aiDesignerProgress.toFixed(3)}`;
      if (key === lastTypeKey) return;
      lastTypeKey = key;
      const prevW = typeCanvas.width;
      const prevH = typeCanvas.height;
      drawHeroTypographyCanvas(
        typeCanvas,
        window.innerWidth,
        window.innerHeight,
        currentDpr,
        displayName,
        heroFade,
        introShiftY,
        nextGenProgress,
        aiDesignerProgress
      );
      if (typeCanvas.width !== prevW || typeCanvas.height !== prevH) {
        typeTex.dispose();
        typeTex = makeTypeTex();
        compUniforms.uType.value = typeTex;
      }
      typeTex.needsUpdate = true;
    };

    // Re-render card atlas & type texture once Satoshi & JetBrains Mono load
    document.fonts?.ready.then(() => {
      atlas.redraw();
      atlas.tex.needsUpdate = true;
      lastTypeKey = "";
    });

    // Fullscreen Composite Quad Scene
    const quadScene = new THREE.Scene();
    const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const compUniforms = {
      uScene: { value: rtScene.texture },
      uMask: { value: rtMask.texture },
      uType: { value: typeTex },
      uRes: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uTime: { value: 0 },
      uPar: { value: new THREE.Vector2(0, 0) },
      uFloorAlpha: { value: 0 },
      uWipe: { value: 0 },
      uWipeCenter: { value: new THREE.Vector2(0.72, 0.36) },
      uGlitch: { value: 0 },
    };

    const compMat = new THREE.ShaderMaterial({
      uniforms: compUniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uScene;
        uniform sampler2D uMask;
        uniform sampler2D uType;
        uniform vec2 uRes;
        uniform float uTime;
        uniform vec2 uPar;
        uniform float uFloorAlpha;
        uniform float uWipe;
        uniform vec2 uWipeCenter;
        uniform float uGlitch;
        varying vec2 vUv;

        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        void main() {
          vec2 uv = vUv;
          vec2 px = uv * uRes;

          // 1. Elliptical deep purplish-black vignette + dual radial violet glows
          vec2 cen = uv - 0.5;
          float vig = smoothstep(0.0, 0.85, length(cen * vec2(1.0, 1.15)));
          vec3 darkBg = mix(vec3(0.055, 0.035, 0.100), vec3(0.043, 0.027, 0.078), vig);

          float g1 = exp(-dot((uv - vec2(0.30, 0.72)) * vec2(1.1, 1.3), (uv - vec2(0.30, 0.72)) * vec2(1.1, 1.3)) * 5.8);
          float g2 = exp(-dot((uv - vec2(0.88, 0.12)) * vec2(1.2, 1.2), (uv - vec2(0.88, 0.12)) * vec2(1.2, 1.2)) * 7.5);
          darkBg += vec3(0.102, 0.063, 0.176) * (g1 * 0.95 + g2 * 0.55);

          // 2. Crisp 12-column flat architectural square grid with subtle mouse parallax
          float isMob = step(uRes.x, 760.0);
          float colSize = mix(uRes.x * 0.075, (uRes.x - 32.0) / 4.0, isMob);
          float marginX = mix(uRes.x * 0.05, 16.0, isMob);
          vec2 gridPx = px - vec2(marginX, 0.0) + uPar * 14.0;
          vec2 cell = abs(fract(gridPx / colSize) - 0.5) * colSize;
          float line = 1.0 - smoothstep(0.0, 1.1, min(cell.x, cell.y));
          float flatGridA = mix(0.045, 0.018, uFloorAlpha);
          darkBg = mix(darkBg, vec3(0.93, 0.92, 0.95), line * flatGridA);

          // 3. Scroll-only tilted 3D lavender perspective floor grid (hidden at rest, visible during NEXT GEN CREATIVE.)
          if (uFloorAlpha > 0.005) {
            // Slightly tilted diagonal horizon plane matching reference scroll stage
            float tiltAngle = -0.11;
            vec2 rUv = uv - vec2(0.5, 0.56);
            vec2 rotUv = vec2(
              rUv.x * cos(tiltAngle) - rUv.y * sin(tiltAngle),
              rUv.x * sin(tiltAngle) + rUv.y * cos(tiltAngle)
            );
            float horizon = 0.06;
            if (rotUv.y < horizon) {
              float depth = max(0.015, horizon - rotUv.y);
              float z = 0.48 / depth;
              float x = (rotUv.x + 0.14 + uPar.x * 0.04) * z * (uRes.x / uRes.y);
              vec2 fGrid = abs(fract(vec2(x * 1.35, z * 1.35 - uTime * 0.22)) - 0.5);
              float fLine = 1.0 - smoothstep(0.0, 0.038 * z, min(fGrid.x, fGrid.y));
              float fog = exp(-z * 0.24) * smoothstep(horizon, horizon - 0.14, rotUv.y);
              darkBg += vec3(0.72, 0.67, 0.95) * fLine * fog * uFloorAlpha * 0.46;
            }
          }

          // 4. Lavender-ringed circular wipe from shifted head to #EDECF1 light canvas on scroll
          float aspect = uRes.x / uRes.y;
          float dist = length((uv - uWipeCenter) * vec2(aspect, 1.0));
          float maxR = 1.55 * max(aspect, 1.0);
          float rad = uWipe * maxR;
          float inLight = smoothstep(rad + 0.012, rad - 0.012, dist) * step(0.001, uWipe);
          float ring = smoothstep(0.022, 0.0, abs(dist - rad)) * step(0.001, uWipe) * (1.0 - smoothstep(0.92, 1.0, uWipe));

          vec3 lightCanvas = vec3(0.929, 0.925, 0.945); // #EDECF1
          lightCanvas = mix(lightCanvas, vec3(0.043, 0.035, 0.067), line * 0.04);
          vec3 bg = mix(darkBg, lightCanvas, inLight);
          bg = mix(bg, vec3(0.706, 0.631, 0.984), ring * 0.92); // #B4A1FB edge ring

          // 5. Composite 3D Silhouette + Orbiting Tool Cards
          vec4 sc = texture2D(uScene, uv);
          vec3 col = mix(bg, sc.rgb, sc.a);

          // 6. Composite Typography with Silhouette-vs-Card Mask + preserved #B4A1FB lavender accent dot
          vec2 tUv = uv;
          if (uGlitch > 0.001) {
            float band = floor(uv.y * 28.0);
            float n = hash12(vec2(band, floor(uTime * 45.0))) - 0.5;
            if (abs(n) > 0.22) {
              tUv.x += n * 0.045 * uGlitch;
            }
          }
          vec4 ty = texture2D(uType, clamp(tUv, 0.0, 1.0));
          float silMask = texture2D(uMask, clamp(tUv, 0.0, 1.0)).r;
          vec3 typeLight = vec3(0.929, 0.925, 0.945); // #EDECF1 over dark/cards and over black AI DESIGNER sil
          vec3 typeDark  = vec3(0.043, 0.035, 0.067); // #0B0911 over light #E8E6F0 sil and over light #EDECF1 canvas
          vec3 baseTypeCol = mix(
            mix(typeLight, typeDark, smoothstep(0.35, 0.65, silMask)),
            mix(typeDark, typeLight, smoothstep(0.35, 0.65, silMask)),
            inLight
          );
          // Preserve #B4A1FB lavender square period (blue channel higher than red)
          float isAccent = clamp((ty.b - ty.r) * 4.5, 0.0, 1.0);
          vec3 typeCol = mix(baseTypeCol, vec3(0.706, 0.631, 0.984), isAccent);
          col = mix(col, typeCol, ty.a);

          // 7. 30fps subtle film grain
          float grain = (hash12(px + floor(uTime * 30.0) * 17.3) - 0.5) * 0.028;
          col += grain;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    const quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compMat);
    quadScene.add(quadMesh);

    // Interaction state
    let pointerNdcX = 0;
    let pointerNdcY = 0;
    let smoothYaw = 0;
    let smoothPitch = 0;
    let parX = 0;
    let parY = 0;

    let orbitAngle = 0.35;
    let wheelVel = 0;
    let isDragging = false;
    let lastDragX = 0;
    let hoveredIdx = -1;

    const raycaster = new THREE.Raycaster();
    const pointerVec = new THREE.Vector2();
    const cornerProjVec = new THREE.Vector3();
    const cardCorners = [
      new THREE.Vector3(-0.36, -0.36, 0),
      new THREE.Vector3(0.36, -0.36, 0),
      new THREE.Vector3(0.36, 0.36, 0),
      new THREE.Vector3(-0.36, 0.36, 0),
    ];
    let lastStageBoxActive = false;
    const emitStageCardBox = (
      box: { left: number; top: number; width: number; height: number } | null
    ) => {
      if (!box && !lastStageBoxActive) return;
      lastStageBoxActive = box !== null;
      window.dispatchEvent(new CustomEvent("stage-card-box", { detail: box }));
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      pointerNdcX = nx;
      pointerNdcY = ny;
      pointerVec.set(nx, ny);

      if (isDragging) {
        const dx = e.clientX - lastDragX;
        lastDragX = e.clientX;
        wheelVel += dx * 0.022;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest("[data-stage-drag]")) return;
      isDragging = true;
      lastDragX = e.clientX;

      if (hoveredIdx >= 0 && cardEntries[hoveredIdx]) {
        cardEntries[hoveredIdx].spinTarget += Math.PI * 2;
        soundEngine.ui("click", Math.max(0, Math.min(1, pointerVec.x * 0.5 + 0.5)));
      }
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (progressRef.current < 0.25 && visibleRef.current) {
        wheelVel += Math.sign(e.deltaY) * Math.min(1.6, Math.abs(e.deltaY) * 0.008);
      }
    };

    let lastWinW = window.innerWidth;
    let lastWinH = window.innerHeight;
    let lastDpr = currentDpr;

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      lastWinW = w;
      lastWinH = h;
      lastDpr = nextDpr;
      currentDpr = nextDpr;
      renderer.setPixelRatio(currentDpr);
      renderer.setSize(w, h, false);

      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      rtW = Math.max(2, Math.floor(w * currentDpr));
      rtH = Math.max(2, Math.floor(h * currentDpr));
      rtScene.setSize(rtW, rtH);
      rtMask.setSize(rtW, rtH);
      compUniforms.uRes.value.set(w, h);
      cardEntries.forEach((c) => c.mat.uniforms.uRes.value.set(rtW, rtH));
      lastTypeKey = "";
    };

    const resizeObs =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => onResize()) : null;
    resizeObs?.observe(canvas);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      if (!visibleRef.current) {
        rafId = 0;
        emitStageCardBox(null);
        return;
      }
      rafId = requestAnimationFrame(animate);

      const curDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (
        window.innerWidth !== lastWinW ||
        window.innerHeight !== lastWinH ||
        curDpr !== lastDpr
      ) {
        onResize();
      }

      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;
      const dp = disciplineProgressRef ? disciplineProgressRef.current : progressRef.current;
      const now = performance.now();

      const isMobile = window.innerWidth <= 760;

      // Smooth 3-act scroll curves across dp [0..1]
      const smooth01 = (a: number, b: number, x: number) => {
        const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return u * u * (3 - 2 * u);
      };

      const toNext = smooth01(0.06, 0.26, dp);
      const wipe = smooth01(0.50, 0.70, dp);
      const toDisc = smooth01(0.58, 0.76, dp);
      const floorAlpha = smooth01(0.08, 0.24, dp) * (1 - smooth01(0.48, 0.62, dp));

      // Camera parallax + scroll dolly/tilt
      const targetYaw = pointerNdcX * 0.055 - toNext * 0.08 * (1 - toDisc);
      const targetPitch = pointerNdcY * 0.035 + toNext * 0.06 * (1 - toDisc);
      smoothYaw += (targetYaw - smoothYaw) * 0.06;
      smoothPitch += (targetPitch - smoothPitch) * 0.06;
      parX += (pointerNdcX - parX) * 0.06;
      parY += (pointerNdcY - parY) * 0.06;

      camera.position.x = Math.sin(smoothYaw) * 7.2;
      camera.position.y = 0.05 + Math.sin(smoothPitch) * 3.8;
      camera.position.z = 7.2 - toNext * 0.35 + toDisc * 0.2;
      camera.lookAt(0, -0.05, 0);

      silUniforms.uWipe.value = wipe;
      silUniforms.uScroll.value = dp;

      // Silhouette choreography: Center -> Bottom-Right (NEXT GEN CREATIVE.) -> Enlarged Center (AI DESIGNER)
      const baseScale = isMobile ? 0.92 : 1.0;
      const rightX = isMobile ? 0.62 : 1.55;
      const rightY = isMobile ? -1.05 : -1.18;
      const rightScale = baseScale * (isMobile ? 0.54 : 0.58);
      const discX = isMobile ? 0.06 : 0.16;
      const discY = isMobile ? -0.32 : -0.22;
      const discScale = baseScale * (isMobile ? 1.04 : 1.15);

      const silX = rightX * toNext * (1 - toDisc) + discX * toDisc;
      const silY = -0.35 + (rightY + 0.35) * toNext * (1 - toDisc) + (discY + 0.35) * toDisc;
      const silScale =
        baseScale + (rightScale - baseScale) * toNext * (1 - toDisc) + (discScale - baseScale) * toDisc;

      silMesh.scale.set(silScale, silScale, 1);
      silMesh.position.set(silX, silY, 0);

      // Move orbiting tool-card ring WITH the shifted silhouette on the right
      const ringScale = 1.0 + (0.64 - 1.0) * toNext;
      cardsGroup.position.set(silX, silY + 0.35 * silScale, 0);
      cardsGroup.scale.setScalar(ringScale);
      cardsGroup.rotation.set(0.24, 0.0, 0.2 - toNext * 0.08);

      // Raycast hovered visible card (front arc or clear side arc)
      if (dp < 0.45) {
        raycaster.setFromCamera(pointerVec, camera);
        const hits = raycaster.intersectObjects(
          cardEntries.map((c) => c.mesh),
          false
        );
        hoveredIdx = -1;
        for (const hit of hits) {
          const idx = hit.object.userData.cardIndex as number;
          const onFront = hit.point.z > -0.35;
          const clearOfHead = Math.abs(hit.point.x - silX) > 1.1 * silScale;
          if (onFront || clearOfHead) {
            hoveredIdx = idx;
            break;
          }
        }
      } else {
        hoveredIdx = -1;
      }

      // Advance tilted 3D orbit (speeds up during shift to spawn subtle ghost trails)
      const speedMult = hoveredIdx >= 0 ? 0.06 : 1.0;
      const shiftBoost = toNext * (1 - wipe) * 0.38;
      const baseOmega = (0.42 + shiftBoost) * speedMult;
      const totalOmega = baseOmega + wheelVel;
      orbitAngle += totalOmega * dt;
      wheelVel *= Math.pow(0.06, dt);

      const cardFade = Math.max(0, 1 - smooth01(0.46, 0.60, dp));
      const radiusX = (isMobile ? 2.0 : 2.95) * (1 + toNext * 0.14);
      const radiusZ = (isMobile ? 1.65 : 2.05) * (1 + toNext * 0.14);
      const haloY = (isMobile ? 1.12 : 1.25) - toNext * 0.42;
      const showGhosts = (Math.abs(totalOmega) > 0.72 || shiftBoost > 0.12) && cardFade > 0.15;

      cardEntries.forEach((entry, idx) => {
        const a = entry.baseAngle + orbitAngle;
        const x = Math.cos(a) * radiusX;
        const z = Math.sin(a) * radiusZ;
        const y = haloY + Math.sin(a * 2.0 + t * 0.4) * 0.12;

        const targetScale = hoveredIdx === idx ? 1.24 : 1.0 + toNext * 0.16;
        entry.hoverScale += (targetScale - entry.hoverScale) * 0.14;
        entry.spinCurrent += (entry.spinTarget - entry.spinCurrent) * 0.12;

        entry.mesh.position.set(x, y, z);
        entry.mesh.scale.setScalar(entry.hoverScale);
        entry.mesh.rotation.set(0, Math.cos(t * 0.8 + idx) * 0.18 + entry.spinCurrent, 0);
        entry.mesh.visible = cardFade > 0.01;
        entry.mat.uniforms.uOpacity.value = cardFade;

        // Fast-spin / scroll-shift ghost echoes
        if (showGhosts) {
          const sign = Math.sign(totalOmega);
          const a1 = a - sign * 0.14;
          const a2 = a - sign * 0.28;
          entry.ghost1.visible = true;
          entry.ghost1.position.set(
            Math.cos(a1) * radiusX,
            haloY + Math.sin(a1 * 2.0 + t * 0.4) * 0.12,
            Math.sin(a1) * radiusZ
          );
          entry.ghost1.rotation.copy(entry.mesh.rotation);
          entry.ghost1.scale.copy(entry.mesh.scale);
          entry.g1Mat.opacity = 0.24 * cardFade;

          entry.ghost2.visible = true;
          entry.ghost2.position.set(
            Math.cos(a2) * radiusX,
            haloY + Math.sin(a2 * 2.0 + t * 0.4) * 0.12,
            Math.sin(a2) * radiusZ
          );
          entry.ghost2.rotation.copy(entry.mesh.rotation);
          entry.ghost2.scale.copy(entry.mesh.scale);
          entry.g2Mat.opacity = 0.10 * cardFade;
        } else {
          entry.ghost1.visible = false;
          entry.ghost2.visible = false;
        }
      });

      // Project hovered 3D card screen bounds for Figma selection frame
      if (hoveredIdx >= 0 && cardEntries[hoveredIdx]?.mesh.visible) {
        cardsGroup.updateMatrixWorld(true);
        const mesh = cardEntries[hoveredIdx].mesh;
        const w = window.innerWidth;
        const h = window.innerHeight;
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        for (const c of cardCorners) {
          cornerProjVec.copy(c).applyMatrix4(mesh.matrixWorld).project(camera);
          const sx = (cornerProjVec.x * 0.5 + 0.5) * w;
          const sy = (-cornerProjVec.y * 0.5 + 0.5) * h;
          if (sx < minX) minX = sx;
          if (sx > maxX) maxX = sx;
          if (sy < minY) minY = sy;
          if (sy > maxY) maxY = sy;
        }
        const pad = 6;
        emitStageCardBox({
          left: Math.round(minX - pad),
          top: Math.round(minY - pad),
          width: Math.max(12, Math.round(maxX - minX + pad * 2)),
          height: Math.max(12, Math.round(maxY - minY + pad * 2)),
        });
      } else {
        emitStageCardBox(null);
      }

      // Compute typography phases: Hero -> NEXT GEN CREATIVE. -> AI DESIGNER
      const heroFade = Math.max(0, 1 - dp * 5.2);
      const introShiftY = -dp * 120;
      const nextGenRise = smooth01(0.12, 0.24, dp) * (1 - smooth01(0.46, 0.56, dp));
      const aiDesignerRise = smooth01(0.60, 0.72, dp);

      let displayName = BRAND.fullName;
      if (scrambleStartRef.current > 0) {
        const elapsed = now - scrambleStartRef.current;
        const dur = 1100;
        if (elapsed < dur) {
          const p = Math.min(1, elapsed / dur);
          const eased = 1 - Math.pow(1 - p, 2);
          const locked = Math.floor(eased * BRAND.fullName.length);
          displayName = BRAND.fullName
            .split("")
            .map((ch, i) => {
              if (ch === " " || i < locked) return ch;
              return SCRAMBLE_POOL[Math.floor((now * 0.08 + i * 7) % SCRAMBLE_POOL.length)];
            })
            .join("");
        } else {
          scrambleStartRef.current = 0;
        }
      }
      syncTypeCanvas(displayName, heroFade, introShiftY, nextGenRise, aiDesignerRise);

      // Update composite uniforms (wipe expands from shifted head position on the right)
      compUniforms.uTime.value = t;
      compUniforms.uPar.value.set(parX, parY);
      compUniforms.uFloorAlpha.value = floorAlpha;
      compUniforms.uWipe.value = wipe;
      compUniforms.uWipeCenter.value.set(isMobile ? 0.62 : 0.72, 0.38);
      compUniforms.uGlitch.value = now < glitchEndRef.current ? 0.7 : 0.0;

      // Pass 1: Render 3D scene color
      silUniforms.uMaskPass.value = 0.0;
      cardEntries.forEach((c) => (c.mat.uniforms.uMaskPass.value = 0.0));
      renderer.setRenderTarget(rtScene);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);

      // Pass 2: Render Silhouette vs Card occlusion mask
      silUniforms.uMaskPass.value = 1.0;
      cardEntries.forEach((c) => (c.mat.uniforms.uMaskPass.value = 1.0));
      renderer.setRenderTarget(rtMask);
      renderer.setClearColor(0x000000, 1);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);

      // Pass 3: Composite full screen
      renderer.setRenderTarget(null);
      renderer.render(quadScene, quadCam);
    };

    wakeLoopRef.current = () => {
      if (!rafId && visibleRef.current) {
        clock.getDelta();
        rafId = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      wakeLoopRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      emitStageCardBox(null);
      resizeObs?.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
      rtScene.dispose();
      rtMask.dispose();
      silTex.dispose();
      silMat.dispose();
      silMesh.geometry.dispose();
      cardGeo.dispose();
      atlas.tex.dispose();
      cardEntries.forEach((c) => {
        c.mat.dispose();
        c.g1Mat.dispose();
        c.g2Mat.dispose();
      });
      typeTex.dispose();
      compMat.dispose();
      quadMesh.geometry.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 pointer-events-none z-[1]"
      style={{
        opacity: heroVisible ? 1 : 0,
        transition: "opacity 0.35s ease",
      }}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="stage w-full h-full block pointer-events-none" />
    </div>
  );
});
