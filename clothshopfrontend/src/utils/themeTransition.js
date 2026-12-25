import { flushSync } from "react-dom";

// Telegram-style theme switch: the new theme grows as a circle from the button that was pressed.
// Uses the View Transitions API; browsers without it (and reduced-motion users) switch instantly.
let origin = { x: 0, y: 0, known: false };
if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", (event) => { origin = { x: event.clientX, y: event.clientY, known: true }; }, { capture: true, passive: true });
}

export function rememberThemeOrigin(event) {
  const target = event?.currentTarget;
  // Keyboard activation has no pointer position, so grow from the middle of the button instead.
  if (target?.getBoundingClientRect && event.detail === 0) {
    const rect = target.getBoundingClientRect();
    origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, known: true };
  }
}

export function runThemeTransition(apply) {
  const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (typeof document.startViewTransition !== "function" || reduced) { apply(); return; }
  const x = origin.known ? origin.x : window.innerWidth / 2;
  const y = origin.known ? origin.y : window.innerHeight / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const transition = document.startViewTransition(() => { flushSync(apply); });
  transition.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 700, easing: "cubic-bezier(.4, 0, .2, 1)", pseudoElement: "::view-transition-new(root)" },
    );
  }).catch(() => {});
}
