import { gsap } from "gsap";

const ease = "power2.out";

// One registration motion ties the chapters together, with a different
// arrival for plates, service rows, the studio stamp, and the contact sheet.
export function animateChapters(main: HTMLElement, small: boolean) {
  for (const name of ["work", "capabilities", "services", "studio", "contact"] as const) {
    const section = main.querySelector<HTMLElement>("#" + name);
    if (!section) continue;
    const spine = section.querySelector(".section-rule, .archive-head");
    const heading = section.querySelector("[id$='-title']");
    if (!spine || !heading) continue;
    const timeline = gsap.timeline({
      defaults: { ease },
      scrollTrigger: {
        id: "kara-chapter-" + name, trigger: section,
        start: "clamp(top 96%)", end: small ? "clamp(top 51%)" : "clamp(top 44%)", scrub: .21, invalidateOnRefresh: true
      }
    });
    timeline.fromTo(spine, { "--rule-length": 0 }, { "--rule-length": 1, duration: .88, ease: "none" }, 0)
      .fromTo(heading.querySelectorAll(".chapter-line"), { yPercent: 110 },
        { yPercent: 0, duration: .69, stagger: .085 }, .12);

    if (name === "work") {
      timeline.fromTo(section.querySelector(".section-title p"), { y: small ? 13 : 26, opacity: .58 },
        { y: 0, opacity: 1, duration: .56 }, .35);
    } else if (name === "services") {
      timeline.fromTo(section.querySelectorAll(".service-list .service-row"), { x: () => Math.min(small ? 10 : 36, Math.max(0, (innerWidth - section.clientWidth) / 2 - 5)), opacity: .52 },
        { x: 0, opacity: 1, stagger: .075, duration: .52 }, .22);
    } else if (name === "studio") {
      timeline.fromTo(section.querySelector(".studio-sign > span"), { rotation: -18, scale: .69 },
        { rotation: 0, scale: 1, duration: .63, ease: "back.out(1.18)" }, .25);
    } else if (name === "contact") {
      timeline.fromTo(section.querySelector(".contact-stock"), { "--stock-open": "8%" },
        { "--stock-open": "100%", duration: .88, ease: "power1.inOut" }, 0);
    }
  }

  // Each plate arrives only when that particular card enters the viewport.
  main.querySelectorAll(".work-item").forEach((item, i) => {
    const art = item.querySelector(".ui-art, .wood-art, .kls-art");
    gsap.fromTo(art,
      { clipPath: i === 0 ? "inset(11% 23% 11% 0%)" : "inset(11% 0% 11% 23%)", y: small ? 12 : 25 },
      { clipPath: "inset(0% 0% 0% 0%)", y: 0, ease, scrollTrigger: {
        id: "kara-project-entrance-" + i, trigger: item, start: "clamp(top 96%)", end: "clamp(top 46%)", scrub: .23
      }}
    );
  });
}
