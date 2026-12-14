import { motion, useScroll, useSpring, type Variants } from "framer-motion";
import React, { useEffect, useRef, useState } from "react";

const REMOTION_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const enterCallbacks = new Map<Element, () => void>();
const exitCallbacks = new Map<Element, () => void>();
let sharedEnterObs: IntersectionObserver | null = null;
let sharedExitObs: IntersectionObserver | null = null;

function getSharedEnterObserver() {
  if (sharedEnterObs || typeof IntersectionObserver === "undefined") return sharedEnterObs;
  sharedEnterObs = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const cb = enterCallbacks.get(entry.target);
          if (cb) cb();
        }
      }
    },
    { rootMargin: "-2% 0px -10% 0px", threshold: 0.08 },
  );
  return sharedEnterObs;
}

function getSharedExitObserver() {
  if (sharedExitObs || typeof IntersectionObserver === "undefined") return sharedExitObs;
  sharedExitObs = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          const cb = exitCallbacks.get(entry.target);
          if (cb) cb();
        }
      }
    },
    { rootMargin: "24px 0px 24px 0px", threshold: 0 },
  );
  return sharedExitObs;
}

function useScrollReveal(
  ref: React.RefObject<HTMLElement | null>,
  immediate: boolean,
  triggerKey: string,
) {
  const [visible, setVisible] = useState(immediate);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    let cancelled = false;
    let observedNode: Element | null = null;
    let r1 = 0;
    let r2 = 0;

    if (immediate) {
      setVisible(false);
      r1 = requestAnimationFrame(() => {
        r2 = requestAnimationFrame(() => {
          if (!cancelled) setVisible(true);
        });
      });
    }

    const startTimer = setTimeout(() => {
      if (cancelled || !ref.current) return;
      const node = ref.current;
      observedNode = node;

      const enterObs = getSharedEnterObserver();
      const exitObs = getSharedExitObserver();
      if (enterObs && exitObs) {
        enterCallbacks.set(node, () => {
          if (!cancelled) setVisible(true);
        });
        exitCallbacks.set(node, () => {
          if (!cancelled && !immediate) setVisible(false);
        });
        enterObs.observe(node);
        exitObs.observe(node);
      }
    }, immediate ? 140 : 60);

    return () => {
      cancelled = true;
      clearTimeout(startTimer);
      if (r1) cancelAnimationFrame(r1);
      if (r2) cancelAnimationFrame(r2);
      if (observedNode) {
        enterCallbacks.delete(observedNode);
        exitCallbacks.delete(observedNode);
        sharedEnterObs?.unobserve(observedNode);
        sharedExitObs?.unobserve(observedNode);
      }
    };
  }, [ref, immediate, triggerKey]);

  return visible;
}

const wordMaskVariants: Variants = {
  hidden: {
    y: "118%",
    opacity: 0,
    scale: 0.94,
    rotate: 2,
  },
  visible: {
    y: "0%",
    opacity: 1,
    scale: 1,
    rotate: 0,
    transition: {
      type: "spring",
      stiffness: 210,
      damping: 19,
      mass: 0.62,
    },
  },
};

const streamWordVariants: Variants = {
  hidden: {
    y: 14,
    opacity: 0,
    scale: 0.94,
  },
  visible: {
    y: 0,
    opacity: 1,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 220,
      damping: 20,
      mass: 0.56,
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
  italicClassName = "serif-italic text-[#C44D68]",
  immediate = false,
  delay = 0.04,
  stagger = 0.07,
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
  const ref = useRef<HTMLHeadingElement | null>(null);
  const fullKey = `${triggerKey}|${text}|${italicText}`;
  const active = useScrollReveal(ref, immediate, fullKey);
  const Tag = motion[as];
  const hasPlain = Boolean(text.trim());
  const hasItalic = Boolean(italicText.trim());

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: delay,
        staggerChildren: Math.max(0.06, stagger),
      },
    },
  };

  return (
    <Tag
      ref={ref as React.RefObject<never>}
      key={fullKey}
      className={className}
      variants={containerVariants}
      initial="hidden"
      animate={active ? "visible" : "hidden"}
    >
      {hasPlain && renderMaskedWords(text, "p")}
      {hasPlain && hasItalic && " "}
      {hasItalic && <em className={italicClassName}>{renderMaskedWords(italicText, "i")}</em>}
    </Tag>
  );
}

export function KineticWordStream({
  as = "p",
  text = "",
  className = "",
  immediate = false,
  delay = 0.08,
  stagger = 0.032,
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
  const ref = useRef<HTMLParagraphElement | null>(null);
  const fullKey = `${triggerKey}|${text.slice(0, 24)}`;
  const active = useScrollReveal(ref, immediate, fullKey);
  const Tag = motion[as];
  const words = text ? text.trim().split(/\s+/) : [];

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: delay,
        staggerChildren: stagger,
      },
    },
  };

  return (
    <Tag
      ref={ref as React.RefObject<never>}
      key={fullKey}
      className={className}
      variants={containerVariants}
      initial="hidden"
      animate={active ? "visible" : "hidden"}
    >
      {words.map((word, idx) => (
        <React.Fragment key={`w-${idx}`}>
          <motion.span className="ks-word" variants={streamWordVariants}>
            {word}
          </motion.span>
          {idx < words.length - 1 ? " " : ""}
        </React.Fragment>
      ))}
    </Tag>
  );
}

export function KineticMediaReveal({
  index = 0,
  delay = 0.05,
  immediate = false,
  className = "",
  triggerKey = "",
  children,
}: {
  index?: number;
  delay?: number;
  immediate?: boolean;
  className?: string;
  triggerKey?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const active = useScrollReveal(ref, immediate, triggerKey);

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={active ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 24, scale: 0.96 }}
      transition={{
        type: "spring",
        stiffness: 185,
        damping: 20,
        mass: 0.65,
        delay: active ? delay + (index % 3) * 0.05 : 0,
      }}
    >
      {children}
    </motion.div>
  );
}

export function KineticSequenceItem({
  index = 0,
  baseDelay = 0.02,
  stagger = 0.05,
  y = 18,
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
  const ref = useRef<HTMLDivElement | null>(null);
  const active = useScrollReveal(ref, immediate, triggerKey);
  const delay = baseDelay + Math.min(index, 4) * stagger;

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y, scale: 0.98 }}
      animate={active ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y, scale: 0.98 }}
      transition={{ duration: 0.42, delay: active ? delay : 0, ease: REMOTION_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function KineticCounter({
  target = 0,
  suffix = "",
  duration = 800,
  className = "",
  triggerKey = "",
}: {
  target: number;
  suffix?: string;
  duration?: number;
  className?: string;
  triggerKey?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const active = useScrollReveal(ref, true, `${triggerKey}|${target}`);
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!active) {
      setVal(0);
      return;
    }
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
  }, [active, target, duration]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`.trim()}>
      {val.toLocaleString("id-ID")}
      {suffix}
    </span>
  );
}

export function KineticTypewriter({
  phrases = [],
  className = "",
  prefix = ">_",
  typeSpeed = 46,
  deleteSpeed = 24,
  holdMs = 1900,
  pauseMs = 260,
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
  const [charCount, setCharCount] = useState(0);
  const [deleting, setDeleting] = useState(false);

  const keySig = phrases.join("|");
  useEffect(() => {
    setPhraseIdx(0);
    setCharCount(0);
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
        <span className="font-semibold text-[#C44D68]" aria-hidden="true">
          {prefix}
        </span>
      )}
      <span>{visibleText}</span>
      <span className="tw-cursor" aria-hidden="true" />
    </span>
  );
}

export function RemotionScrollBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  });

  return <motion.div className="remotion-scroll-bar" style={{ scaleX }} aria-hidden="true" />;
}
