import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  type Variants,
} from "framer-motion";
import React, { useEffect, useRef, useState } from "react";

const REMOTION_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const wordMaskVariants: Variants = {
  hidden: {
    y: "115%",
    opacity: 0,
    scale: 0.94,
  },
  visible: {
    y: "0%",
    opacity: 1,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 195,
      damping: 20,
      mass: 0.65,
    },
  },
};

const streamWordVariants: Variants = {
  hidden: {
    y: 14,
    opacity: 0,
    scale: 0.95,
  },
  visible: {
    y: 0,
    opacity: 1,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 210,
      damping: 20,
      mass: 0.58,
    },
  },
};

const listItemVariants: Variants = {
  hidden: {
    opacity: 0,
    x: -10,
    y: 6,
  },
  visible: {
    opacity: 1,
    x: 0,
    y: 0,
    transition: {
      duration: 0.32,
      ease: REMOTION_EASE,
    },
  },
};

function renderMaskedWords(str: string, prefix: string) {
  const words = str.trim().split(/\s+/);
  return words.map((word, wIdx) => (
    <React.Fragment key={`${prefix}-w-${wIdx}`}>
      <span className="kw-word-mask">
        <motion.span className="kw-word-inner" variants={wordMaskVariants}>
          {word}
        </motion.span>
      </span>
      {wIdx < words.length - 1 ? " " : ""}
    </React.Fragment>
  ));
}

export function KineticChars({
  as = "h2",
  text = "",
  italicText = "",
  className = "",
  italicClassName = "",
  immediate = false,
  delay = 0.08,
  stagger = 0.11,
  triggerKey = "",
}: {
  as?: "h1" | "h2" | "h3" | "span";
  text?: string;
  italicText?: string;
  className?: string;
  italicClassName?: string;
  immediate?: boolean;
  delay?: number;
  stagger?: number;
  triggerKey?: string;
}) {
  const Tag = motion[as];
  const hasPlain = Boolean(text.trim());
  const hasItalic = Boolean(italicText.trim());
  const fullKey = `${triggerKey}|${text}|${italicText}`;

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: delay,
        staggerChildren: stagger,
      },
    },
  };

  if (immediate) {
    return (
      <Tag
        key={fullKey}
        className={className}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {hasPlain && renderMaskedWords(text, "p")}
        {hasPlain && hasItalic && " "}
        {hasItalic && <span className={italicClassName}>{renderMaskedWords(italicText, "i")}</span>}
      </Tag>
    );
  }

  return (
    <Tag
      key={fullKey}
      className={className}
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
    >
      {hasPlain && renderMaskedWords(text, "p")}
      {hasPlain && hasItalic && " "}
      {hasItalic && <span className={italicClassName}>{renderMaskedWords(italicText, "i")}</span>}
    </Tag>
  );
}

export function KineticWordStream({
  as = "p",
  text = "",
  className = "",
  immediate = false,
  delay = 0.16,
  stagger = 0.055,
  triggerKey = "",
}: {
  as?: "p" | "span" | "div";
  text?: string;
  className?: string;
  immediate?: boolean;
  delay?: number;
  stagger?: number;
  triggerKey?: string;
}) {
  const Tag = motion[as];
  const words = text ? text.trim().split(/\s+/) : [];
  const fullKey = `${triggerKey}|${text.slice(0, 24)}`;

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: delay,
        staggerChildren: stagger,
      },
    },
  };

  const inner = words.map((word, idx) => (
    <React.Fragment key={`w-${idx}`}>
      <motion.span className="ks-word" variants={streamWordVariants}>
        {word}
      </motion.span>
      {idx < words.length - 1 ? " " : ""}
    </React.Fragment>
  ));

  if (immediate) {
    return (
      <Tag
        key={fullKey}
        className={className}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {inner}
      </Tag>
    );
  }

  return (
    <Tag
      key={fullKey}
      className={className}
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
    >
      {inner}
    </Tag>
  );
}

export function KineticBulletList({
  items,
  dotClassName,
  className = "",
}: {
  items: string[];
  dotClassName: string;
  className?: string;
}) {
  const listVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: 0.06,
        staggerChildren: 0.055,
      },
    },
  };

  return (
    <motion.ul
      className={className}
      variants={listVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
    >
      {items.map((item) => (
        <motion.li
          key={item}
          variants={listItemVariants}
          className="flex items-start gap-1.5"
        >
          <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${dotClassName}`} />
          <span className="leading-snug">{item}</span>
        </motion.li>
      ))}
    </motion.ul>
  );
}

export function KineticMediaReveal({
  delay = 0.15,
  immediate = false,
  className = "",
  children,
}: {
  delay?: number;
  immediate?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  if (immediate) {
    return (
      <motion.div
        className={className}
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          type: "spring",
          stiffness: 185,
          damping: 20,
          mass: 0.65,
          delay,
        }}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{
        type: "spring",
        stiffness: 185,
        damping: 20,
        mass: 0.65,
        delay,
      }}
    >
      {children}
    </motion.div>
  );
}

export function KineticSequenceItem({
  index = 0,
  baseDelay = 0.04,
  stagger = 0.06,
  y = 14,
  immediate = false,
  className = "",
  triggerKey = "",
  children,
}: {
  index?: number;
  baseDelay?: number;
  stagger?: number;
  y?: number;
  immediate?: boolean;
  className?: string;
  triggerKey?: string;
  children: React.ReactNode;
}) {
  const delay = baseDelay + Math.min(index, 5) * stagger;

  if (immediate) {
    return (
      <motion.div
        key={triggerKey || undefined}
        className={className}
        initial={{ opacity: 0, y }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, delay, ease: REMOTION_EASE }}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      key={triggerKey || undefined}
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.52, delay: Math.min(index, 3) * 0.05, ease: REMOTION_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function BlueprintBackdrop({
  label = "SKALA 1:100 · TOKO & DIGITAL",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = layerRef.current;
    const host = el?.parentElement;
    if (!el || !host || typeof window === "undefined") return;
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) {
      return;
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      const rect = host.getBoundingClientRect();
      el.style.setProperty("--bp-x", `${Math.round(e.clientX - rect.left)}px`);
      el.style.setProperty("--bp-y", `${Math.round(e.clientY - rect.top)}px`);
      el.style.setProperty("--bp-spot", "1");
    };

    const onLeave = () => {
      el.style.setProperty("--bp-spot", "0");
    };

    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave);
    return () => {
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={layerRef}
      className={`blueprint-backdrop ${className}`.trim()}
      aria-hidden="true"
    >
      <div className="blueprint-grid-base" />
      <div className="blueprint-grid-spot" />
      <span className="blueprint-cross is-tl">+</span>
      <span className="blueprint-cross is-tr">+</span>
      <span className="blueprint-cross is-bl">+</span>
      <span className="blueprint-cross is-br">+</span>
      {label && <span className="blueprint-spec-tag">{label}</span>}
    </div>
  );
}

export function TiltCard({
  children,
  className = "",
  tiltDeg = 0,
}: {
  children: React.ReactNode;
  className?: string;
  tiltDeg?: number;
}) {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const springRx = useSpring(rx, { stiffness: 260, damping: 24, mass: 0.55 });
  const springRy = useSpring(ry, { stiffness: 260, damping: 24, mass: 0.55 });
  const [glare, setGlare] = useState({ x: 50, y: 50, active: false });

  const updateTilt = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    rx.set((0.5 - py) * 5);
    ry.set((px - 0.5) * 6);
    setGlare({ x: px * 100, y: py * 100, active: true });
  };

  const resetTilt = () => {
    rx.set(0);
    ry.set(0);
    setGlare((prev) => ({ ...prev, active: false }));
  };

  return (
    <div className="tilt-card-perspective h-full">
      <motion.div
        className={`relative h-full ${className}`}
        style={{
          rotateX: springRx,
          rotateY: springRy,
          rotateZ: tiltDeg,
          transformStyle: "preserve-3d",
        }}
        whileTap={{ scale: 0.985 }}
        onPointerMove={updateTilt}
        onPointerDown={updateTilt}
        onPointerLeave={resetTilt}
        onPointerUp={resetTilt}
        onPointerCancel={resetTilt}
      >
        <span
          className="tilt-card-glare"
          aria-hidden="true"
          style={{
            opacity: glare.active ? 1 : 0,
            background: `radial-gradient(circle 220px at ${glare.x}% ${glare.y}%, rgba(255, 253, 249, 0.22), rgba(216, 231, 188, 0.08) 44%, transparent 74%)`,
          }}
        />
        {children}
      </motion.div>
    </div>
  );
}

export function KineticCounter({
  target = 0,
  suffix = "",
  duration = 950,
  className = "",
}: {
  target: number;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const [val, setVal] = useState(0);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(eased * target));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return (
    <span className={`tabular-nums ${className}`.trim()}>
      {val.toLocaleString("id-ID")}
      {suffix}
    </span>
  );
}

export function KineticTypewriter({
  phrases = [],
  className = "",
  prefix = ">_",
  typeSpeed = 48,
  deleteSpeed = 24,
  holdMs = 2100,
  pauseMs = 120,
}: {
  phrases: string[];
  className?: string;
  prefix?: string;
  typeSpeed?: number;
  deleteSpeed?: number;
  holdMs?: number;
  pauseMs?: number;
}) {
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [charCount, setCharCount] = useState(() => (phrases[0] ?? "").length);
  const [deleting, setDeleting] = useState(false);

  const keySig = phrases.join("|");
  useEffect(() => {
    setPhraseIdx(0);
    setCharCount((phrases[0] ?? "").length);
    setDeleting(false);
  }, [keySig]);

  useEffect(() => {
    if (!phrases.length) return undefined;
    const current = phrases[phraseIdx % phrases.length] || "";
    let delay = deleting ? deleteSpeed : typeSpeed;

    if (!deleting && charCount === current.length) {
      delay = holdMs;
    } else if (deleting && charCount === 0) {
      delay = pauseMs;
    }

    const timer = setTimeout(() => {
      if (!deleting) {
        if (charCount < current.length) {
          setCharCount((c) => c + 1);
        } else {
          setDeleting(true);
        }
      } else if (charCount > 0) {
        setCharCount((c) => c - 1);
      } else {
        setDeleting(false);
        setPhraseIdx((idx) => (idx + 1) % phrases.length);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [phrases, phraseIdx, charCount, deleting, typeSpeed, deleteSpeed, holdMs, pauseMs]);

  const activePhrase = phrases.length ? phrases[phraseIdx % phrases.length] : "";
  const visibleText = activePhrase.slice(0, charCount);

  return (
    <span className={`tw-shell ${className}`.trim()} aria-label={activePhrase}>
      {prefix && (
        <span className="font-semibold text-[var(--ink-muted)]" aria-hidden="true">
          {prefix}
        </span>
      )}
      <span>{visibleText}</span>
      <span className="tw-cursor" aria-hidden="true" />
    </span>
  );
}

export function RemotionScrollBar({
  containerRef,
}: {
  containerRef?: React.RefObject<HTMLElement | null>;
}) {
  const { scrollYProgress } = useScroll(
    containerRef ? { container: containerRef } : undefined,
  );
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  });

  return <motion.div className="remotion-scroll-bar" style={{ scaleX }} aria-hidden="true" />;
}

export function RemotionHeroBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="hero-aurora-a" />
      <div className="hero-aurora-b" />
      <div className="hero-grid-overlay" />
      <div className="hero-keynote-sweep" />
      <span className="hero-cross is-tl">+</span>
      <span className="hero-cross is-tr">+</span>
      <span className="hero-cross is-bl">+</span>
      <span className="hero-cross is-br">+</span>

      <svg
        viewBox="0 0 360 180"
        className="hero-orbit-svg absolute inset-0 h-full w-full"
        fill="none"
        preserveAspectRatio="none"
      >
        <motion.path
          d="M-12 142 C 96 112, 204 148, 372 44"
          stroke="url(#heroOrbitGrad)"
          strokeWidth="1.25"
          strokeDasharray="4 4"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.75 }}
          transition={{ duration: 1.15, ease: REMOTION_EASE }}
        />
        <defs>
          <linearGradient id="heroOrbitGrad" x1="0" y1="0" x2="360" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8fa2d6" stopOpacity="0.14" />
            <stop offset="55%" stopColor="#55669c" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#b5d38f" stopOpacity="0.65" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export function KineticBrandLogo({
  label = "Store",
  onClick,
}: {
  label?: string;
  onClick: () => void;
}) {
  const brandChars = ["P", "e", "v", "i", "t", "a"];

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.94 }}
      transition={{ type: "spring", stiffness: 320, damping: 22 }}
      className="group flex min-w-0 items-center gap-2 pl-0.5 text-left"
    >
      <motion.span
        initial={{ scale: 0.72, rotate: -10, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 250, damping: 18, mass: 0.7 }}
        className="brand-emblem-shell shrink-0"
        aria-hidden="true"
      >
        <span className="brand-emblem-ring" />
        <span className="brand-emblem-tile">
          <span className="brand-sheen-layer" />
          <motion.svg
            viewBox="0 0 24 24"
            className="brand-orbit-spark relative z-10 h-[18px] w-[18px]"
            fill="none"
          >
            <motion.path
              d="M7.5 18.5V6H12.6C15.1 6 16.6 7.4 16.6 9.6C16.6 11.8 15.1 13.2 12.6 13.2H7.5"
              stroke="currentColor"
              strokeWidth="2.35"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0.2 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.72, ease: REMOTION_EASE }}
            />
            <motion.path
              d="M17.5 4.2L18.1 5.9L19.8 6.5L18.1 7.1L17.5 8.8L16.9 7.1L15.2 6.5L16.9 5.9L17.5 4.2Z"
              fill="var(--lime)"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                type: "spring",
                stiffness: 280,
                damping: 16,
                delay: 0.22,
              }}
            />
          </motion.svg>
        </span>
      </motion.span>

      <span className="flex min-w-0 flex-col justify-center leading-none">
        <span className="display-font inline-flex items-baseline gap-1 text-[14.5px] font-extrabold tracking-[-0.015em] text-[var(--ink)]">
          <span>
            {brandChars.map((ch, idx) => (
              <motion.span
                key={`${ch}-${idx}`}
                initial={{ y: 7, opacity: 0, scale: 0.9 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 20,
                  delay: idx * 0.028,
                }}
                className="inline-block"
              >
                {ch}
              </motion.span>
            ))}
          </span>

          <motion.span
            initial={{ scale: 0.86, opacity: 0, y: 2 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{
              type: "spring",
              stiffness: 240,
              damping: 19,
              delay: 0.16,
            }}
            className="brand-pill-tag inline-flex items-center gap-1 rounded-full bg-[var(--lime)] px-1.5 py-[1.5px] text-[10px] font-bold tracking-normal text-[var(--lime-ink)]"
          >
            <span className="brand-sheen-layer" />
            <span className="brand-live-dot shrink-0" aria-hidden="true" />
            <span className="relative z-10">{label}</span>
          </motion.span>
        </span>

        <span className="mono-font mt-[2px] truncate text-[9px] font-medium tracking-tight text-[var(--ink-muted)]">
          store.pevita
        </span>
      </span>
    </motion.button>
  );
}
