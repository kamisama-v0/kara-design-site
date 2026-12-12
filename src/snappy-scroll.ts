import { useEffect } from "react";
import { gsap } from "gsap";

const DESKTOP_MOTION = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Spacebar"]);

// Keep the real document scrollbar. No fixed wrapper, section snap, or virtual position:
// sticky artwork, ScrollTrigger, the keyboard, and native hash links share the same scroll.
export function useSnappyScroll() {
  useEffect(() => {
    const conditions = gsap.matchMedia();
    conditions.add(DESKTOP_MOTION, () => {
      let tween: gsap.core.Tween | null = null;
      let target = 0;
      let direction = 0;
      const model = { y: 0 };

      const cancel = () => {
        tween?.kill();
        tween = null;
        direction = 0;
      };

      const nativelyScrollable = (event: WheelEvent) => event.composedPath().some(node => {
        if (!(node instanceof HTMLElement) || node === document.documentElement || node === document.body) return false;
        if (node.matches("input, select, textarea, [contenteditable]:not([contenteditable=false]), [data-native-scroll]")) return true;
        return node.scrollHeight > node.clientHeight + 1 && /^(auto|scroll|overlay)$/.test(getComputedStyle(node).overflowY);
      });

      const wheel = (event: WheelEvent) => {
        if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey ||
            event.altKey || !event.deltaY || Math.abs(event.deltaX) >= Math.abs(event.deltaY) || nativelyScrollable(event)) {
          cancel();
          return;
        }
        const root = document.scrollingElement;
        if (!root) return;
        const max = Math.max(0, root.scrollHeight - root.clientHeight);
        const y = Math.max(0, window.scrollY);
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? root.clientHeight : 1;
        const delta = event.deltaY * unit;
        const sign = Math.sign(delta);
        const base = tween && sign === direction ? target : y;
        const runway = root.clientHeight * 1.05;

        // Reversal starts from the visible position, not from the old target.
        const next = gsap.utils.clamp(0, max, y + gsap.utils.clamp(-runway, runway, base + delta - y));
        if (!tween && Math.abs(next - y) < .01) return;

        event.preventDefault();
        if (tween && next === target) return;
        cancel();
        target = next;
        direction = sign;
        model.y = y;
        let lastApplied = window.scrollY;
        tween = gsap.to(model, {
          y: next,
          duration: .26,
          ease: "power3.out",
          onUpdate: () => {
            // Yield if a native scroll or a layout correction has moved the document.
            if (Math.abs(window.scrollY - lastApplied) > 3) { cancel(); return; }
            window.scrollTo({top: model.y, behavior: "instant"});
            lastApplied = window.scrollY;
          },
          onComplete: () => { tween = null; direction = 0; }
        });
      };
      const click = (event: MouseEvent) => {
        cancel();
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        const link = event.composedPath().find(node => node instanceof HTMLAnchorElement) as HTMLAnchorElement | undefined;
        const hash = link?.getAttribute("href");
        if (!link || !hash?.startsWith("#") || hash.length === 1 || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
        const destination = document.getElementById(hash.slice(1));
        const root = document.scrollingElement;
        if (!destination || !root) return;

        event.preventDefault();
        if (location.hash !== hash) history.pushState(null, "", hash);
        if (!destination.hasAttribute("tabindex")) destination.tabIndex = -1;
        destination.focus({preventScroll:true});
        const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
        const start = window.scrollY;
        const end = gsap.utils.clamp(0, root.scrollHeight - root.clientHeight,
          start + destination.getBoundingClientRect().top - padding);
        if (link.classList.contains("skip") || Math.abs(end - start) < 2) {
          window.scrollTo({top:end, behavior:"instant"});
          return;
        }

        // Native smooth anchor scrolling can be interrupted by a ScrollTrigger
        // refresh when the Services accordion reflows while crossing it.
        model.y = start;
        tween = gsap.to(model, {
          y: end,
          duration: gsap.utils.clamp(.32, .62, .28 + Math.abs(end-start) / 14000),
          ease: "power3.inOut",
          onUpdate: () => window.scrollTo({top:model.y, behavior:"instant"}),
          onComplete: () => { tween = null; direction = 0; }
        });
      };
      const keydown = (event: KeyboardEvent) => { if (SCROLL_KEYS.has(event.key)) cancel(); };
      window.addEventListener("wheel", wheel, {passive:false});
      window.addEventListener("keydown", keydown, true);
      window.addEventListener("pointerdown", cancel, {passive:true, capture:true});
      window.addEventListener("click", click);
      window.addEventListener("hashchange", cancel);
      window.addEventListener("popstate", cancel);
      window.addEventListener("resize", cancel);
      return () => {
        cancel();
        window.removeEventListener("wheel", wheel);
        window.removeEventListener("keydown", keydown, true);
        window.removeEventListener("pointerdown", cancel, true);
        window.removeEventListener("click", click);
        window.removeEventListener("hashchange", cancel);
        window.removeEventListener("popstate", cancel);
        window.removeEventListener("resize", cancel);
      };
    });
    return () => conditions.revert();
  }, []);
}
