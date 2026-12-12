import React, {useEffect, useId, useRef, useState, useSyncExternalStore} from "react";
import {createRoot} from "react-dom/client";
import {flushSync} from "react-dom";
import {installFieldTransition} from "./field-transition";
import "./field-transition.css";
import {rememberFieldPlate} from "./field-transition-mobile";
import "./tailwind.css";
import "./style.css";
import "./motion.css";
import "./ground-study-card.css";
import { BackToTop } from "./BackToTop";
import { ThemeToggle } from "./ThemeToggle";
import { useScrollMotion } from "./scroll-motion";
import { useSnappyScroll } from "./snappy-scroll";
import { Capabilities, KlsProject } from "./Archive";
import { ServiceAccordion } from "./ServiceAccordion";
import { RegisteredWire } from "./RegisteredWire";
import { KModelView, type ModelState } from "./KModelView";

const UI = "https://karaui.kamisama-v0.my.id/";
const SOURCE = "https://github.com/kamisama-v0/Karaui";
const NORZEIN = "https://norzein-akbar.netlify.app/";
const MAIL = "ztzyrant@gmail.com";
const CLI = "npx shadcn@latest add @karaui/model-selector";

function Arrow({dir="up",size=20}:{dir?:"up"|"right"|"down";size?:number}){
  return <svg aria-hidden="true" className={"arrow "+dir} width={size} height={size} viewBox="0 0 24 24" fill="none"><path d="M5 19 19 5M5.5 5H19v13.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square"/></svg>
}
function Mark(){return <svg aria-hidden="true" viewBox="0 0 33 32" width="32" height="32"><path fill="currentColor" d="M1 1h7v30H1zm10 14L23 1h9L19 16l13 15h-9L11 17z"/></svg>}
function Logo(){return <a className="logo inline-flex items-center whitespace-nowrap" href="#top" aria-label="Kara Design, back to top"><Mark/><b>kara<span>design</span></b></a>}
function Header(){
 const [menu,open]=useState(false); const toggle=useRef<HTMLButtonElement>(null);
 useEffect(()=>{const fn=(e:KeyboardEvent)=>{if(e.key==="Escape" && menu){open(false);toggle.current?.focus()}}; document.addEventListener("keydown",fn); return()=>document.removeEventListener("keydown",fn)},[menu]);
 const links=[["Work","#work"],["Capabilities","#capabilities"],["Services","#services"],["Studio","#studio"]];
 return <header className="site-head relative z-10"><div className="frame head-inner"><Logo/><nav className="desktop-nav" aria-label="Main navigation">{links.map(([s,h])=><a key={s} href={h}>{s}</a>)}</nav><a className="head-contact" href="#contact">Start a project <Arrow size={16}/></a><ThemeToggle/><button ref={toggle} type="button" className="menu-toggle" onClick={()=>open(!menu)} aria-expanded={menu} aria-controls="phone-menu" aria-label={menu?"Close menu":"Open menu"}><span/><span/></button></div>{menu&&<nav className="phone-nav frame" id="phone-menu" aria-label="Mobile navigation">{[...links,["Start a project","#contact"]].map(([s,h])=><a key={s} href={h} onClick={()=>open(false)}>{s}<Arrow size={18}/></a>)}</nav>}</header>
}
function Wire(){const pattern=useId();
return <svg className="wire" viewBox="0 0 480 480" fill="none" aria-hidden="true"><defs><pattern id={pattern} width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" stroke="#656b62" strokeWidth=".7"/></pattern></defs><rect width="480" height="480" fill={"url(#"+pattern+")"}/><g transform="translate(30 19)"><g fill="#c4f554" fillOpacity=".10" stroke="#c4f554" strokeWidth="1.9" strokeLinejoin="round"><path d="m113 122 37-22 45 28-37 22zM113 122l45 28v203l-45-28zM158 150l37-22v202l-37 23zM192 212l86-108 44 26-84 108 90 112-41 26-95-115z"/><path d="m278 104 38-23 44 26-38 23zM322 130l38-23-85 108-37 23zM238 238l37-23 91 112-38 23zM328 350l38-23-42 27-37 22z"/></g><g stroke="#d7d9cb" strokeWidth="1" strokeDasharray="4 6"><path d="M72 102v286m-13-41 312 0M137 72l229 142"/></g></g></svg>
}
const reducedQuery = "(prefers-reduced-motion: reduce)";
function watchMotion(notify:()=>void){const mq=window.matchMedia(reducedQuery);mq.addEventListener("change",notify);return ()=>mq.removeEventListener("change",notify)}
function ObjectStudy(){
 const [choice,setMode]=useState<"auto"|0|1|"3d">("auto");
 const [modelState,setModelState]=useState<ModelState>("loading");
 const reduced=useSyncExternalStore(watchMotion,()=>window.matchMedia(reducedQuery).matches,()=>false);
 const mode=reduced&&choice==="auto"?0:choice;const [imageOk,setOk]=useState(true);
 return <figure className="specimen relative isolate overflow-hidden">
  <div className="specimen-top"><span><i/> KARA / FORM STUDY</span><span>FIG. 01</span></div>
  <div className="stage overflow-hidden" data-mode={mode}>
  <div className="picture" aria-hidden={mode===1 || (mode==="3d" && modelState==="ready")}>{imageOk?<img src="/art/hero.webp" alt="A sculptural letter K in layered graphite with a lime-green inset." fetchPriority="high" onError={()=>setOk(false)}/>:<Wire/>}</div>
  <div className="blueprint" aria-hidden={mode!==1}><RegisteredWire/></div><div className="scan-film" aria-hidden="true"><RegisteredWire/></div><div className="scan-line" aria-hidden="true"/>{mode==="3d"&&<KModelView onState={setModelState}/>}</div>
  <span className="reg r1" aria-hidden="true"/><span className="reg r2" aria-hidden="true"/>
  <figcaption className="specimen-bottom"><span className="obj-label">{mode==="auto"?<><span className="motion-caption">↓ Scroll to scan</span><span className="manual-caption">01 / Object</span></>:mode==="3d"?(modelState==="ready"?"Drag to turn":modelState==="fallback"?"Still image":"3D study"):mode===0?"01 / Object":"02 / Blueprint"}</span><div className="switch" role="group" aria-label="Form study views"><button data-auto type="button" aria-label="Follow scrolling" aria-pressed={mode==="auto"} onClick={()=>setMode("auto")}>Auto</button><button type="button" aria-label="Show object" aria-pressed={mode===0} onClick={()=>setMode(0)}>01</button><button type="button" aria-label="Show blueprint" aria-pressed={mode===1} onClick={()=>setMode(1)}>02</button><button type="button" data-mode3d aria-label="Explore in 3D" aria-pressed={mode==="3d"} onClick={()=>{if(mode!=="3d"){setModelState("loading");setMode("3d")}}}>3D</button></div></figcaption>
 </figure>
}
function Hero(){return <section className="hero frame" aria-labelledby="judul"><div className="hero-copy flex min-w-0 flex-col items-start"><p className="eyebrow imprint"><span className="small-k"/> Independent web design &amp; development</p><h1 id="judul">Kara<br/><em>Design<span>.</span></em></h1><p className="byline">by Muhammad Zein Akbar</p><div className="hero-foot"><p>I design websites, build apps, and connect the software and devices behind them.</p><a className="btn primary inline-flex items-center justify-between" href="#work">View work <Arrow dir="down" size={18}/></a></div></div><ObjectStudy/></section>}
async function copyText(text:string){try {await navigator.clipboard.writeText(text);return true}catch{return false}}
function Terminal(){
 const [copied,set]=useState("");const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 return <div className="terminal"><div className="terminal-top"><span className="dot"/><span>REGISTRY / SHADCN</span></div><code><span>$ </span>{CLI}</code><button type="button" className="copy" onClick={async()=>{set(await copyText(CLI)?"Copied":"Select the command to copy it"); clearTimeout(timer.current);timer.current=setTimeout(()=>set(""),2400)}} aria-label="Copy the Kara UI install command"><svg width="15" height="17" viewBox="0 0 16 18" fill="none" aria-hidden="true"><rect x="5" y="5" width="9" height="11" rx="1" stroke="currentColor"/><path d="M11 4V2H2v11h2" stroke="currentColor"/></svg></button><span className="copy-status" aria-live="polite">{copied}</span></div>
}
function RevealLine({children}:{children:React.ReactNode}){
  return <span className="chapter-mask"><span className="chapter-line">{children}</span></span>;
}
function GroundStudyCard(){
  return <article className="ground-study" id="from-ground-up-study" aria-labelledby="ground-study-title">
    <div className="ground-study-copy">
      <p className="eyebrow quiet">01.4 / Interactive field study</p>
      <h3 id="ground-study-title">From Ground <em>Up.</em></h3>
      <p>Build a tropical pavilion one scroll at a time, from the first footing to the last light.</p>
      <a className="inline-link ground-study-launch" href="/from-ground-up/">Open the 3D study <Arrow size={15}/></a>
    </div>
    <a className="ground-study-plate" href="/from-ground-up/" tabIndex={-1} aria-hidden="true">
      <span className="eyebrow ground-study-meta"><span>AXONOMETRIC STUDY</span><span>FIG. 04 / 04</span></span>
      <img loading="lazy" decoding="async" width="1080" height="720" src="/art/ground-up/figures-04-complete.webp" alt=""/>
      <span className="eyebrow ground-study-meta"><span>GROUND / FRAME / SHELL / LIGHT</span><span>KA / 01</span></span>
    </a>
  </article>
}
function Work(){return <section className="works frame space" id="work" aria-labelledby="work-title"><div className="section-rule"><span className="eyebrow">01 / Portfolio</span><span className="eyebrow quiet">Project index</span></div><div className="section-title"><h2 id="work-title"><RevealLine>Selected <em>work.</em></RevealLine></h2><div><p>A component library, two Bali websites, and a pavilion you can build with a scroll.</p><a className="inline-link" href="/project-map/">Explore the project map <Arrow size={15}/></a></div></div><div className="work-grid grid">
 <article className="work-item min-w-0"><div className="ui-art relative block overflow-hidden"><span className="art-label">K / UI</span><div className="ui-display" aria-hidden="true"><b>Kara <span>UI</span></b><div className="tile-sample"><i/><i/><i/></div></div><Terminal/></div><div className="work-name"><div><p className="eyebrow quiet">01.1 / Component registry</p><h3><a href={UI}>Kara UI <Arrow size={24}/></a></h3></div></div><p className="work-desc">React components for AI interfaces and everyday product UI. Add them with the shadcn CLI, then make them yours in your own codebase.</p><a className="inline-link" href={UI+"components/agents/model-selector"}>Try the Model Selector <Arrow size={15}/></a></article>
 <article className="work-item min-w-0"><a className="wood-art relative block overflow-hidden" href={NORZEIN} aria-label="Visit Norzein Akbar’s website"><img loading="lazy" src="/art/norzein-yard.jpg" alt="Stacked timber at Norzein Akbar’s yard in Kerobokan"/><span className="archive-caption">NORZEIN AKBAR<br/><small>ULIN WOOD ARCHIVE</small></span></a><div className="work-name"><div><p className="eyebrow quiet">01.2 / Business website</p><h3><a href={NORZEIN}>Norzein Akbar <Arrow size={24}/></a></h3></div></div><p className="work-desc">A site for an ulin timber yard in Kerobokan, Bali. Visitors can explore the grain, read the journal, and get directions before visiting the yard.</p><a className="inline-link" href={NORZEIN}>Visit the website <Arrow size={15}/></a></article>
 </div><KlsProject/><GroundStudyCard/></section>}
const services: readonly (readonly [string,string])[] = [
 ["Business websites","Landing pages, catalogues, and company sites. We start with what visitors need to know, then give them a clear next step."],
 ["Product interfaces","Design and development for dashboards and web apps, including the screens people see while waiting, when there’s no data, or when something goes wrong."],
 ["Component systems","Reusable components for product teams, with interaction patterns and documentation that make the next feature easier to build."]
];
function Services(){return <section className="services frame space" id="services" aria-labelledby="service-title"><div className="section-rule"><span className="eyebrow">03 / Services</span></div><div className="service-layout"><h2 id="service-title"><RevealLine>What I <em>do.</em></RevealLine></h2><ServiceAccordion items={services}/></div></section>}
function Studio(){return <section className="studio frame space" id="studio" aria-labelledby="studio-title"><div className="section-rule"><span className="eyebrow">04 / Studio</span></div><div className="studio-layout"><div className="studio-sign"><span aria-hidden="true"><Mark/></span><small className="eyebrow">Independent studio</small></div><div><h2 id="studio-title"><RevealLine>I’m <em>Zein.</em></RevealLine></h2><p>I’m Muhammad Zein Akbar, the designer and developer behind Kara Design. I work from the first sketch through to the code, paying attention to how a heading wraps, how a button responds, and how a page reads on a phone.</p><p>Kara UI is where I share the pieces worth using again.</p><p className="studio-motto" lang="fr">Du dessin au geste.</p><div className="flex flex-wrap gap-x-6"><a href={UI} className="inline-link">Explore Kara UI <Arrow size={16}/></a><a href={SOURCE} className="inline-link">View on GitHub <Arrow size={16}/></a></div></div></div></section>}
function Contact(){return <section className="contact" id="contact" aria-labelledby="contact-title"><div className="contact-stock" aria-hidden="true"/><div className="frame"><div className="section-rule"><span className="eyebrow">05 / Contact</span><span className="eyebrow">Kara Design</span></div><div className="contact-layout"><h2 id="contact-title"><RevealLine>What are we</RevealLine>{" "}<RevealLine><em>making?</em></RevealLine></h2><div><p>Tell me what you’d like to build and who it’s for. If you have references or a launch date in mind, send those too.</p><a className="btn primary inline-flex items-center justify-between" href={"mailto:"+MAIL+"?subject="+encodeURIComponent("Kara Design project brief")}>Email your brief <Arrow size={19}/></a><a className="mail" href={"mailto:"+MAIL}>{MAIL}</a></div></div></div></section>}
function App(){useScrollMotion();useSnappyScroll();useEffect(()=>{if(!["#work","#kls-title"].includes(location.hash)||performance.getEntriesByType("navigation").some(e=>(e as PerformanceNavigationTiming).type==="back_forward"))return; const id=requestAnimationFrame(()=>{if(scrollY<24)document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:"instant"})});return()=>cancelAnimationFrame(id)},[]);return <><a className="skip" href="#main">Skip to content</a><div id="top" tabIndex={-1}/><Header/><main id="main"><Hero/><Work/><Capabilities/><Services/><Studio/><Contact/></main><footer className="frame footer"><p>Kara Design by Muhammad Zein Akbar</p><a href="https://github.com/ztzyrant">GitHub <Arrow size={13}/></a><a href="#top">Back to top <Arrow size={13}/></a></footer><BackToTop/></>}
installFieldTransition();
rememberFieldPlate();
const root=createRoot(document.getElementById("root")!);
if ((performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type==="back_forward") {
  flushSync(()=>root.render(<App/>));
} else root.render(<App/>);