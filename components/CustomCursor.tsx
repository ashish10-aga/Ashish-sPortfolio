"use client";

import { useEffect, useRef } from "react";

/** Fine-pointer enhancement. The HTML controls remain the source of every action. */
export default function CustomCursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Narrow viewport previews often report a fine pointer even though the
    // interaction model is touch. Keep the native cursor in that composition.
    if (!finePointer.matches || reducedMotion.matches || window.innerWidth <= 700) return;

    document.body.classList.add("has-custom-cursor");
    let targetX = -100, targetY = -100, ringX = -100, ringY = -100;
    let active = "";
    let frame = 0;
    const render = () => {
      ringX += (targetX - ringX) * 0.22;
      ringY += (targetY - ringY) * 0.22;
      dot.current?.style.setProperty("transform", `translate3d(${targetX}px, ${targetY}px, 0)`);
      ring.current?.style.setProperty("transform", `translate3d(${ringX}px, ${ringY}px, 0)`);
      frame = requestAnimationFrame(render);
    };
    const move = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      const element = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-cursor]") : null;
      const next = element?.dataset.cursor ?? "";
      if (next !== active) {
        ring.current?.setAttribute("data-state", next);
        active = next;
      }
      ring.current?.classList.remove("is-hidden");
      dot.current?.classList.remove("is-hidden");
    };
    const leave = () => { ring.current?.classList.add("is-hidden"); dot.current?.classList.add("is-hidden"); };
    const down = () => ring.current?.classList.add("is-down");
    const up = () => ring.current?.classList.remove("is-down");
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerleave", leave);
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    frame = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frame);
      document.body.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
    };
  }, []);

  return <div className="cursor-layer" aria-hidden="true"><div ref={dot} className="cursor-dot is-hidden" /><div ref={ring} className="cursor-ring is-hidden" /></div>;
}
