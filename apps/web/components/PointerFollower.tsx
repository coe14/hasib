import { useEffect, useRef } from "react";
import "./pointer.css";

export function PointerFollower() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const mark = ref.current;
    const allowed = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    let x = 0, y = 0, targetX = 0, targetY = 0;
    let previous = 0;

    function hide() {
      cancelAnimationFrame(frame);
      frame = 0;
      mark.hidden = true;
    }

    function draw(now: number) {
      // Time-based interpolation keeps the same feel on high-refresh displays.
      const fraction = 1 - Math.exp(-Math.max(1, now - previous) / 48);
      previous = now;
      x += (targetX - x) * fraction;
      y += (targetY - y) * fraction;
      const settled = Math.hypot(targetX - x, targetY - y) < 0.2;
      if (settled) { x = targetX; y = targetY; }
      mark.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      frame = settled ? 0 : requestAnimationFrame(draw);
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || !allowed.matches) return hide();
      targetX = event.clientX;
      targetY = event.clientY;
      if (mark.hidden) {
        x = targetX;
        y = targetY;
        mark.hidden = false;
      }
      if (!frame) {
        previous = performance.now();
        frame = requestAnimationFrame(draw);
      }
    }

    function press(event: PointerEvent) {
      if (event.pointerType !== "mouse") hide();
    }

    function configure() {
      hide();
      window.removeEventListener("pointermove", move);
      if (allowed.matches) window.addEventListener("pointermove", move, { passive: true });
    }
    configure();
    allowed.addEventListener("change", configure);
    document.addEventListener("pointerleave", hide);
    window.addEventListener("pointerdown", press);
    window.addEventListener("pointercancel", hide);
    window.addEventListener("blur", hide);
    return () => {
      hide();
      allowed.removeEventListener("change", configure);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", hide);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointercancel", hide);
      window.removeEventListener("blur", hide);
    };
  }, []);

  return <div ref={ref} className="pointer-follower" aria-hidden="true" hidden />;
}
