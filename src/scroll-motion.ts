import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { animateChapters } from "./chapter-motion";

gsap.registerPlugin(ScrollTrigger);

/** Choreography tracks the real document scroll, including the desktop wheel easing. */
export function useScrollMotion() {
  useEffect(() => {
    const main = document.querySelector<HTMLElement>("#main");
    if (!main) return;
    const initialAnchor = window.location.hash.slice(1);
    const initialJump = requestAnimationFrame(() => {
      const formerAnchors: Record<string, string> = { atas: "top", utama: "main", karya: "work", layanan: "services", kontak: "contact" };
      if (initialAnchor) document.getElementById(formerAnchors[initialAnchor] ?? initialAnchor)?.scrollIntoView({ behavior: "instant" });
    });
    const mq = gsap.matchMedia();
    const panels = Array.from(main.querySelectorAll<HTMLElement>("[data-archive-row]"));
    const refresh = () => ScrollTrigger.refresh();
    let live = true;
    document.fonts.ready.then(() => { if (live) refresh(); });

    // Refresh after accordion height settles, not on each animated frame.
    const list = main.querySelector(".service-list");
    let layoutTimer: ReturnType<typeof setTimeout> | undefined;
    const observer = new ResizeObserver(() => {
      clearTimeout(layoutTimer);
      layoutTimer = setTimeout(refresh, 105);
    });
    if (list) observer.observe(list);

    mq.add({
      motion: "(prefers-reduced-motion: no-preference)",
      small: "(max-width: 680px)",
      all: "all"
    }, (context) => {
      const { motion, small } = context.conditions!;
      const study = main.querySelector<HTMLElement>(".specimen")!;
      const film = main.querySelector<HTMLElement>(".scan-film")!;
      const hairline = main.querySelector<HTMLElement>(".scan-line")!;
      const body = main.querySelector<HTMLElement>("[data-archive]");

      // Only the active plate changes; text is plain, fully exposed HTML in every mode.
      const select = (index: number) => {
        body?.querySelectorAll("[data-plate]").forEach((plate, i) =>
          plate.setAttribute("data-active", String(i === index)));
        panels.forEach((p,i) => p.setAttribute("data-current",String(i === index)));
      };
      if (panels.length) {
        const updateActive = () => {
          const line = innerHeight * (small ? 0.58 : 0.48);
          let selected = 0;
          panels.forEach((el,i) => { if (el.getBoundingClientRect().top <= line) selected = i; });
          select(selected);
        };
        updateActive();
        // Only read row positions when crossing a threshold, never every scroll tick.
        panels.forEach((el) => ScrollTrigger.create({
          trigger: el, start: small ? "top 58%" : "top 48%", end: "bottom top",
          onEnter: updateActive, onLeaveBack: updateActive, onRefresh: updateActive
        }));
      }
      if (!motion) return;

      const scan = gsap.timeline({ defaults: { duration: 1, ease: "none" },
        scrollTrigger: { id: "kara-form-scan", trigger: study,
          // On narrow phones, the first scroll should already do visible work.
          start: small ? "clamp(top 65%)" : "clamp(top 18%)",
          end: small ? "bottom 28%" : "bottom 40%", scrub: 0.22, invalidateOnRefresh: true }
      });
      scan.fromTo(film, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)" }, 0)
          .fromTo(hairline, { x: 0 }, { x: () => study.clientWidth - 1 }, 0);

      animateChapters(main, small);
      panels.forEach((p, index) => {
        // Move the framed interface inside its fixed inspection plate. Cursor
        // tilt lives on a separate child, so the two inputs never compete.
        const plate = body?.querySelectorAll<HTMLElement>("[data-plate]")[index];
        const screen = (small ? p : plate)?.querySelector(".cap-scroll");
        if (screen) {
          gsap.fromTo(screen, { y: small ? 13 : 29, scale: small ? .94 : .90, rotate: small ? -1.25 : -2 },
            { y: 0, scale: 1, rotate: 0, ease: "power2.out",
              scrollTrigger: {
                trigger: small ? p.querySelector(".archive-inline")! : p,
                start: small ? "top 95%" : "top 62%",
                end: small ? "top 56%" : "top 20%",
                scrub: .39
              } });
        }
        gsap.fromTo(p, {"--read":0}, {"--read":1,ease:"none",
          scrollTrigger:{trigger:p,start:"top 87%",end:"center 49%",scrub:true}});
      });
    }, main);
    return () => {
      live = false;
      cancelAnimationFrame(initialJump);
      observer.disconnect();
      clearTimeout(layoutTimer);
      mq.revert();
    };
  }, []);
}
