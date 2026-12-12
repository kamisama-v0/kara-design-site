import { useEffect, useRef } from "react";
import "./back-to-top.css";

export function BackToTop() {
  const link = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const element = link.current;
    if (!element) return;

    const root = document.scrollingElement ?? document.documentElement;
    const hero = document.querySelector(".hero");
    const protectedLinks = Array.from(document.querySelectorAll("#contact a, .footer a"));
    let frame: number | null = null;
    let visible = false;
    let previousProgress = -1;

    function measure() {
      frame = null;
      if (!element) return;
      const y = Math.max(0, root.scrollTop);
      const max = Math.max(0, root.scrollHeight - root.clientHeight);
      const threshold = hero
        ? hero.getBoundingClientRect().bottom <= 0
        : y >= root.clientHeight;

      // Yield to a contact/footer control if the two actual hit areas would overlap.
      const hasRoom = !threshold || protectedLinks.length === 0 || (() => {
        const button = element.getBoundingClientRect();
        return !protectedLinks.some((target) => {
          const bounds = target.getBoundingClientRect();
          return button.left < bounds.right + 8 && button.right > bounds.left - 8
            && button.top < bounds.bottom + 8 && button.bottom > bounds.top - 8;
        });
      })();
      const nextVisible = (threshold && hasRoom && max > 0)
        || document.activeElement === element;
      if (visible !== nextVisible) {
        visible = nextVisible;
        element.toggleAttribute("data-visible", visible);
        element.inert = !visible;
      }

      if (visible) {
        const progress = max > 0 ? Math.min(100, Math.round(y / max * 1000) / 10) : 0;
        if (progress !== previousProgress) {
          previousProgress = progress;
          element.style.setProperty("--back-top-progress", String(100 - progress));
        }
      }
    }

    function schedule() {
      if (frame === null) frame = requestAnimationFrame(measure);
    }

    element.inert = true;
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    if (hero) observer.observe(hero);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    element.addEventListener("blur", schedule);
    measure();
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
      element.removeEventListener("blur", schedule);
    };
  }, []);

  return (
    <a ref={link} className="back-top" href="#top" aria-label="Back to top">
      <svg className="back-top__plate" viewBox="0 0 56 56" aria-hidden="true" focusable="false">
        <path className="back-top__track" d="M28 1H46L55 10V55H1V1H28Z" />
        <path className="back-top__progress" d="M28 1H46L55 10V55H1V1H28Z" pathLength="100" />
        <path className="back-top__index" d="M50 7H55V12M28 0V5" />
      </svg>
      <svg className="back-top__arrow" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <path d="M10 16V4m-5 5 5-5 5 5" />
      </svg>
      <span className="back-top__label" aria-hidden="true">TOP</span>
    </a>
  );
}
