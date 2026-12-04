"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Section content rises in as it scrolls into view. Nothing is hidden until this runs, and nothing at all
// when the visitor asks for reduced motion, so the page reads the same without it.
const TARGETS = "main .section .wrap > *, main .section .cards > *, main .band__inner";

export function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const fold = window.innerHeight;
    const els = Array.from(document.querySelectorAll<HTMLElement>(TARGETS)).filter(
      (el) => !el.classList.contains("rv--in") && el.getBoundingClientRect().top > fold * 0.92,
    );
    if (!els.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("rv--in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    els.forEach((el) => {
      el.classList.add("rv");
      io.observe(el);
    });
    return () => {
      io.disconnect();
      // Anything still waiting goes back to plain, visible content.
      els.forEach((el) => {
        if (!el.classList.contains("rv--in")) el.classList.remove("rv");
      });
    };
  }, [pathname]);

  return null;
}
