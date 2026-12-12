import React from "react";
import { CAPABILITIES, SCREEN_SOURCES } from "./capabilities-content";
import "./archive.css";

export { KlsProject } from "./KlsArchive";
const sequence = (number: number) => String(number).padStart(2, "0");
type Capability = (typeof CAPABILITIES)[number];

function pointerTilt(event: React.PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse" || !matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
  const surface = event.currentTarget;
  const box = surface.getBoundingClientRect();
  const clamp = (number: number) => Math.max(-1, Math.min(1, number));
  const x = clamp((event.clientX - box.left) / box.width * 2 - 1);
  const y = clamp((event.clientY - box.top) / box.height * 2 - 1);
  surface.style.setProperty("--glass-x", String(x));
  surface.style.setProperty("--glass-y", String(y));
}

function resetTilt(event: React.PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty("--glass-x");
  event.currentTarget.style.removeProperty("--glass-y");
}

function Plate({capability, index, decorative = false}: {capability: Capability; index: number; decorative?: boolean}) {
  const screen = SCREEN_SOURCES[capability.key];
  const screenPath = "/art/screen-" + capability.key;
  const portrait = screen.format === "portrait";
  const sizes = portrait
    ? "(max-width: 680px) 43vw, (max-width: 1200px) 16vw, 205px"
    : "(max-width: 680px) 83vw, (max-width: 1200px) 45vw, 590px";
  const [missing, setMissing] = React.useState(false);
  return (
    <figure className="cap-plate" data-screen-missing={missing} data-format={screen.format} data-screen-key={capability.key}
      onPointerMove={decorative ? undefined : pointerTilt} onPointerLeave={decorative ? undefined : resetTilt}
      onPointerCancel={decorative ? undefined : resetTilt}>
      {missing ? <p className="cap-unavailable">Preview unavailable.</p> : <div className="cap-scroll">
        <div className="cap-tilt">
          <div className="cap-window">
            <div className="cap-toolbar" aria-hidden="true">
              <span className="cap-lights"><i/><i/><i/></span>
              <span>{screen.label}</span>
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M5.5 2.5h-3v3m8-3h3v3m0 5v3h-3m-5 0h-3v-3" stroke="currentColor"/></svg>
            </div>
            <img className="cap-screen" src={screenPath + ".webp"}
              srcSet={screenPath + ".webp " + screen.width + "w, " + screenPath + "-hd.webp " + (portrait ? 832 : 1320) + "w"}
              sizes={sizes} alt={decorative ? "" : screen.alt}
              width={screen.width} height={screen.height} style={{ aspectRatio: screen.width + " / " + screen.height }} loading="lazy" decoding="async"
              onError={() => setMissing(true)} />
          </div>
        </div>
      </div>}
      <figcaption className="cap-plate-caption" aria-hidden="true">
        <span><i /> {screen.type}</span>
        <span>FIG. {sequence(index + 1)} <i className="cap-plate-divider" /> {sequence(CAPABILITIES.length)}</span>
      </figcaption>
    </figure>
  );
}

export function Capabilities() {
  return (
    <section className="project-archive capabilities frame space" id="capabilities" data-archive aria-labelledby="capabilities-title">
      <span id="archive" className="cap-anchor" aria-hidden="true" />
      <header className="archive-head">
        <div>
          <span className="eyebrow quiet">02 / Capabilities</span>
          <h2 id="capabilities-title"><span className="chapter-mask"><span className="chapter-line">What I <em>build.</em></span></span></h2>
        </div>
        <p>From a browser window to a device on your desk. Five kinds of projects you can bring me.</p>
      </header>
      <div className="archive-layout">
        <div className="archive-visual" aria-hidden="true" onPointerMove={pointerTilt} onPointerLeave={resetTilt} onPointerCancel={resetTilt}>
          {CAPABILITIES.map((capability, index) =>
            <div key={capability.key} data-plate={capability.key} data-active={index === 0}>
              <Plate capability={capability} index={index} decorative />
            </div>
          )}
        </div>
        <ol className="archive-index">
          {CAPABILITIES.map((capability, index) =>
            <li key={capability.key} id={"capability-" + capability.key} data-archive-row={capability.key} data-current={index === 0}>
              <div className="archive-meta"><span>{sequence(index + 1)} / {capability.kicker}</span><span className="index-tick" aria-hidden="true" /></div>
              <h3>{capability.title}</h3>
              <div className="archive-inline"><Plate capability={capability} index={index} /></div>
              <p>{capability.description}</p>
              <ul aria-label="Tools and approaches" className="cap-tags">
                {capability.tags.map(tag => <li key={tag}>{tag}</li>)}
              </ul>
              <p className="cap-source">On screen: <a href={SCREEN_SOURCES[capability.key].href}>{SCREEN_SOURCES[capability.key].label}</a>
                <span> · {SCREEN_SOURCES[capability.key].type}</span>
              </p>
            </li>
          )}
        </ol>
      </div>
    </section>
  );
}

