"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
}

// SSR renders with useEffect (useLayoutEffect warns during server rendering);
// the browser gets useLayoutEffect so the hidden state is applied before paint,
// avoiding a visible-then-hidden flash for content already on screen at load.
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function Reveal({ children, className = "" }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  // Default -- and the only state possible without JS -- is always visible.
  // JS may only ever move this to "hidden" (then "visible" again on scroll),
  // never the reverse, so a failed/disabled/unsupported script leaves content
  // exactly as a no-JS visitor would see it.
  const [state, setState] = useState<"visible" | "hidden">("visible");

  useIsomorphicLayoutEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      return;
    }

    const alreadyInView = node.getBoundingClientRect().top < window.innerHeight;
    if (alreadyInView) {
      return;
    }

    setState("hidden");

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("visible");
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
        state === "visible" ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
      } ${className}`}
    >
      {children}
    </div>
  );
}
