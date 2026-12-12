import { useRef, useState } from "react";
import "./kls-archive.css";

const source = "https://github.com/zTzyrant/zTzyrant/tree/main/images/Projects/KLS";
const plates = [
  { id: "landing", label: "Property landing", kind: "KLS Properties" },
  { id: "properties", label: "Property homepage", kind: "KLS Properties" },
  { id: "architecture", label: "Architecture", kind: "Design & architecture" },
  { id: "design", label: "Design", kind: "Design & architecture" },
  { id: "cleaning", label: "Cleaning", kind: "KLS Cleaning" },
] as const;
const number = (i: number) => String(i + 1).padStart(2, "0");

export function KlsProject() {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const preview = useRef<HTMLDivElement>(null);
  const [isOpen, setOpen] = useState(false);
  const [selected, select] = useState(2);
  const [failed, setFailed] = useState(false);
  const plate = plates[selected];

  function open(event: React.MouseEvent<HTMLButtonElement>) {
    if (!dialog.current || dialog.current.open) return;
    trigger.current = event.currentTarget;
    dialog.current.showModal();
    setOpen(true);
  }

  function change(index: number) {
    if (index === selected) return;
    preview.current?.scrollTo({top:0, left:0, behavior:"instant"});
    setFailed(false);
    select(index);
  }

  return (
    <article className="kls-project work-item" aria-labelledby="kls-title">
      <button type="button" className="kls-art" onClick={open} aria-haspopup="dialog" aria-label="Open KLS Bali Estate screenshots">
        <img src="/art/archive-kls.webp" alt="" width={1120} height={806} loading="lazy" decoding="async" />
        <span className="kls-art-tag" aria-hidden="true">View archive <span>↗</span></span>
      </button>
      <div className="kls-copy">
        <p className="eyebrow quiet">01.3 / Previous build · Front-end development</p>
        <h3 id="kls-title">KLS Bali Estate</h3>
        <p>Six React websites for one Bali property business. The screenshots show the earlier build, not the current website.</p>
        <button type="button" className="inline-link kls-open" onClick={open} aria-haspopup="dialog">Browse archived screens <span aria-hidden="true">↗</span></button>
      </div>

      <dialog ref={dialog} className="kls-dialog" aria-labelledby="kls-dialog-title" aria-describedby="kls-dialog-description" data-native-scroll
        onClose={() => { setOpen(false); trigger.current?.focus({preventScroll:true}); }}
        onClick={event => {
          if (event.target !== event.currentTarget) return;
          const rect = event.currentTarget.getBoundingClientRect();
          if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.currentTarget.close();
        }}>
        <header className="kls-dialog-head">
          <div>
            <p className="eyebrow">Selected work / 01.3</p>
            <h2 id="kls-dialog-title">KLS Bali Estate</h2>
            <p id="kls-dialog-description">Archive of the earlier React build.</p>
          </div>
          <button autoFocus type="button" className="kls-close" aria-label="Close KLS archive" onClick={() => dialog.current?.close()}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
          </button>
        </header>
        <div className="kls-dialog-body">
          <aside className="kls-index" aria-label="Archived pages">
            <p className="eyebrow kls-index-title">Archived pages <span>{number(plates.length - 1)}</span></p>
            <ol>
              {plates.map((item,index) => (
                <li key={item.id}>
                  <button type="button" aria-label={item.label} aria-pressed={index === selected} onClick={()=>change(index)}>
                    <span className="kls-index-number">{number(index)}</span>
                    <span>{item.label}<small>{item.kind}</small></span>
                  </button>
                </li>
              ))}
            </ol>
            <a className="kls-source" href={source}>Original screenshots on GitHub <span aria-hidden="true">↗</span></a>
          </aside>

          <figure className="kls-preview">
            <figcaption>
              <span className="kls-preview-label" aria-live="polite">{number(selected)} / {plate.label}</span>
              <span className="kls-preview-note">Scroll to inspect</span>
            </figcaption>
            <div ref={preview} className="kls-preview-scroll" tabIndex={0} role="region" aria-label="Full-page screenshot">
              {isOpen && (failed
                ? <p className="kls-image-error">Preview unavailable. <a href={source}>See the GitHub archive.</a></p>
                : <img key={plate.id} src={"/art/kls/" + plate.id + ".webp"} alt={plate.label + " screenshot from the earlier KLS Bali Estate website."} decoding="async" onError={()=>setFailed(true)} />)}
            </div>
          </figure>
        </div>
      </dialog>
    </article>
  );
}
