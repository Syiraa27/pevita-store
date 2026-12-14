import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

function useViewportActive(targetRef: React.RefObject<HTMLElement | null>) {
  const [active, setActive] = useState(true);

  useEffect(() => {
    const el = targetRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setActive(entry.isIntersecting);
        }
      },
      { rootMargin: "120px 0px 120px 0px", threshold: 0.01 },
    );

    obs.observe(el);
    return () => obs.disconnect();
  }, [targetRef]);

  return active;
}

interface PlexusNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  accent: boolean;
}

export function AmbientPlexus({
  hostRef,
}: {
  hostRef: React.RefObject<HTMLElement | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReduced = useReducedMotion();
  const inView = useViewportActive(hostRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current ?? canvas?.parentElement;
    if (!canvas || !host) return undefined;

    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let raf = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let isDark = document.documentElement.getAttribute("data-theme") === "dark";

    const pointer = { x: -9999, y: -9999, active: false };
    const nodes: PlexusNode[] = [];

    const readTheme = () => {
      isDark = document.documentElement.getAttribute("data-theme") === "dark";
    };

    const seedNodes = (w: number, h: number) => {
      const count = 20;
      const speedScale = 0.28;
      nodes.length = 0;
      for (let i = 0; i < count; i += 1) {
        const angle = (i * 2.39996) % (Math.PI * 2);
        const speed = speedScale * (0.6 + ((i * 37) % 10) / 14);
        nodes.push({
          x: ((i * 97 + 31) % Math.max(1, Math.round(w))) * 0.94 + w * 0.03,
          y: ((i * 139 + 53) % Math.max(1, Math.round(h))) * 0.92 + h * 0.04,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: i % 4 === 0 ? 2.2 : 1.5,
          accent: i % 5 === 0,
        });
      }
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(240, rect.width);
      height = Math.max(200, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedNodes(width, height);
    };

    const drawFrame = (advance: boolean) => {
      ctx.clearRect(0, 0, width, height);
      const linkDist = 112;
      const linkDistSq = linkDist * linkDist;

      const lineRGB = isDark ? "216, 231, 188" : "85, 102, 156";
      const accentRGB = isDark ? "243, 208, 192" : "27, 32, 52";
      const maxLineAlpha = isDark ? 0.2 : 0.22;
      const nodeAlpha = isDark ? 0.42 : 0.34;

      if (advance) {
        for (const n of nodes) {
          n.x += n.vx;
          n.y += n.vy;

          if (n.x < 8) {
            n.x = 8;
            n.vx = Math.abs(n.vx);
          } else if (n.x > width - 8) {
            n.x = width - 8;
            n.vx = -Math.abs(n.vx);
          }
          if (n.y < 8) {
            n.y = 8;
            n.vy = Math.abs(n.vy);
          } else if (n.y > height - 8) {
            n.y = height - 8;
            n.vy = -Math.abs(n.vy);
          }
        }
      }

      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < linkDistSq) {
            const alpha = (1 - Math.sqrt(d2) / linkDist) * maxLineAlpha;
            ctx.strokeStyle = `rgba(${lineRGB}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        if (pointer.active) {
          const pdx = a.x - pointer.x;
          const pdy = a.y - pointer.y;
          const pd2 = pdx * pdx + pdy * pdy;
          if (pd2 < linkDistSq) {
            const pAlpha =
              (1 - Math.sqrt(pd2) / linkDist) * (maxLineAlpha + 0.14);
            ctx.strokeStyle = `rgba(${accentRGB}, ${pAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      for (const n of nodes) {
        ctx.fillStyle = `rgba(${n.accent ? accentRGB : lineRGB}, ${nodeAlpha})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = () => {
      if (!inView || document.hidden || prefersReduced) return;
      drawFrame(true);
      raf = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    resize();
    drawFrame(false);

    if (inView && !prefersReduced && !document.hidden) {
      raf = requestAnimationFrame(tick);
    }

    const themeObs = new MutationObserver(() => {
      readTheme();
      if (prefersReduced || !inView) drawFrame(false);
    });
    themeObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    window.addEventListener("resize", resize);
    host.addEventListener("pointermove", onPointerMove, { passive: true });
    host.addEventListener("pointerleave", onPointerLeave);

    return () => {
      cancelAnimationFrame(raf);
      themeObs.disconnect();
      window.removeEventListener("resize", resize);
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [hostRef, inView, prefersReduced]);

  return (
    <canvas
      ref={canvasRef}
      className="ambient-plexus-canvas"
      aria-hidden="true"
    />
  );
}
