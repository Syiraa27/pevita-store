import { motion, useScroll, useSpring, type Variants } from "framer-motion";
import React, { useEffect, useState } from "react";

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
  italicClassName = "serif-italic text-[#2F4F24]",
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
        {hasItalic && <em className={italicClassName}>{renderMaskedWords(italicText, "i")}</em>}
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
      {hasItalic && <em className={italicClassName}>{renderMaskedWords(italicText, "i")}</em>}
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
  baseDelay = 0.02,
  stagger = 0.03,
  y = 8,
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
  const delay = baseDelay + Math.min(index, 4) * stagger;

  if (immediate) {
    return (
      <motion.div
        key={triggerKey || undefined}
        className={className}
        initial={{ opacity: 0, y }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.26, delay, ease: REMOTION_EASE }}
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
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.26, delay: 0.02, ease: REMOTION_EASE }}
    >
      {children}
    </motion.div>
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
        <span className="font-semibold text-[#2F4F24]" aria-hidden="true">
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
