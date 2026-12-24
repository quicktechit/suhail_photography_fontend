import { useEffect, useRef, type RefObject } from "react";

/** Runs `update` once, then at most once per frame on scroll/resize. */
export function useScrollFrame(update: () => void) {
  useEffect(() => {
    let raf = 0;
    const run = () => {
      raf = 0;
      update();
    };
    const schedule = () => {
      raf ||= requestAnimationFrame(run);
    };
    run();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [update]);
}

/** Writes the section's scroll progress (0..1) into the --pfn-p CSS variable without re-rendering. */
export function useSectionProgress<T extends HTMLElement>(): RefObject<T> {
  const ref = useRef<T>(null);
  const update = useRef(() => {
    const el = ref.current;
    if (!el) return;
    let p = 1;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      p = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height * 0.55)));
    }
    el.style.setProperty("--pfn-p", p.toFixed(4));
  }).current;
  useScrollFrame(update);
  return ref;
}

export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [locked]);
}

export function useKeyDown(handler: (e: KeyboardEvent) => void) {
  useEffect(() => {
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handler]);
}
