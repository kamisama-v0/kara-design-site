import { useEffect, useId, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from "react";
import "./accordion.css";

type Service = readonly [title: string, description: string];

const motionQuery = "(prefers-reduced-motion: reduce)";
const entryLine = .76;
const deadbandPixels = 7;

// The range only measures the button rows. Open bodies can expand freely
// without moving the boundaries that decide which row is active.
function useServiceProgress(
  list: RefObject<HTMLDivElement | null>,
  count: number,
  setOpen: Dispatch<SetStateAction<number[]>>
) {
  useEffect(() => {
    const el = list.current;
    if (!el || !count) return;
    const motion = matchMedia(motionQuery);
    const triggers = Array.from(el.querySelectorAll<HTMLElement>(".service-trigger"));
    let length = 1;
    let step: number | null = null;
    let previousPhase: -1 | 0 | 1 | null = null;
    let frame = 0;
    let geometryDirty = true;
    let scrolled = false;

    const sample = () => {
      frame = 0;
      if (motion.matches) return;
      const remeasure = geometryDirty;
      const moved = scrolled;
      scrolled = false;
      if (remeasure) {
        geometryDirty = false;
        const collapsedHeight = triggers.reduce((total, trigger) => total + trigger.offsetHeight, 0);
        length = Math.max(innerHeight * .34, collapsedHeight * .85);
      }

      const distance = innerHeight * entryLine - el.getBoundingClientRect().top;
      const phase = distance < -deadbandPixels ? -1 : distance > length + deadbandPixels ? 1 : 0;
      const formerPhase = previousPhase;
      const reentered = phase === 0 && formerPhase !== 0;
      previousPhase = phase;
      if (step === null || reentered || remeasure) {
        const firstSample = step === null;
        const next = Math.max(0, Math.min(count - 1, Math.floor(distance / length * count)));
        step = next;
        // Never act on resize alone or restore a different row just for leaving reduced motion.
        if (moved && (firstSample || !remeasure) && phase === 0) setOpen(old => old.length === 1 && old[0] === next ? old : [next]);
        return;
      }

      let next = step;
      while (next < count - 1 && distance >= length * (next + 1) / count + deadbandPixels) next++;
      while (next > 0 && distance < length * next / count - deadbandPixels) next--;
      if (next === step) return;
      step = next;
      if (!moved || (phase !== 0 && formerPhase !== 0)) return;
      setOpen(old => old.length === 1 && old[0] === next ? old : [next]);
    };
    const queue = () => {
      if (!motion.matches && !frame) frame = requestAnimationFrame(sample);
    };
    const onScroll = () => {
      scrolled = true;
      queue();
    };
    const onResize = () => {
      geometryDirty = true;
      queue();
    };
    const onPreference = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      step = null;
      previousPhase = null;
      onResize();
    };

    const observer = new ResizeObserver(onResize);
    triggers.forEach(trigger => observer.observe(trigger));
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize, { passive: true });
    motion.addEventListener("change", onPreference);
    queue();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      motion.removeEventListener("change", onPreference);
    };
  }, [list, count, setOpen]);
}

export function ServiceAccordion({ items }: { items: readonly Service[] }) {
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number[]>([0]);
  useServiceProgress(list, items.length, setOpen);

  const toggle = (index: number) =>
    setOpen(previous => previous.includes(index) ? previous.filter(item => item !== index) : [...previous, index]);

  return (
    <div className="service-list" ref={list}>
      {items.map(([title, description], i) => (
        <ServiceRow key={title} index={i} title={title} description={description}
          expanded={open.includes(i)} onToggle={() => toggle(i)} />
      ))}
    </div>
  );
}

function ServiceRow({ index, title, description, expanded, onToggle }: {
  index: number; title: string; description: string;
  expanded: boolean; onToggle: () => void;
}) {
  const id = useId();
  const trigger = id + "-trigger";
  const panel = id + "-panel";
  return (
    <div className="service-row" data-expanded={expanded}>
      <h3 className="service-heading">
        <button type="button" id={trigger} aria-controls={panel} aria-expanded={expanded}
          className="service-trigger" onClick={onToggle}>
          <span className="eyebrow" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <span className="service-name">{title}</span>
          <span className="plus" aria-hidden="true" />
        </button>
      </h3>
      <div id={panel} role="region" aria-labelledby={trigger} aria-hidden={!expanded}
        inert={!expanded} className="service-panel">
        <div className="service-clip"><p>{description}</p></div>
      </div>
    </div>
  );
}
