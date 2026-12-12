import React, {useEffect, useRef, useState} from "react";
import {createRoot} from "react-dom/client";
import {flushSync} from "react-dom";
import {installFieldTransition} from "./field-transition";
import "./field-transition.css";
import {playFieldArrival} from "./field-transition-mobile";
import "@fontsource-variable/manrope";
import "@fontsource-variable/newsreader/wght-italic.css";
import {ThemeToggle} from "./ThemeToggle";
import "./ground-up.css";
import {groundStops, makeGroundSnap} from "./ground-up-snap";

const chapters = [
  {key:"01", name:"Ground", title:"Mark the ground.", note:"The builders unfold their blueprint beside the concrete plinth and check the footprint before raising the frame.", image:"01-site", alt:"Two builders read a blueprint beside the low concrete foundation"},
  {key:"02", name:"Frame", title:"Raise the frame.", note:"The crew checks the plan as the posts go up. Timber beams tie them together.", image:"02-frame", alt:"Two brick-style builders beside the rising timber frame"},
  {key:"03", name:"Shell", title:"Make shade.", note:"Screens and glass close in the rooms. A broad overhang shelters the terrace from sun and rain.", image:"03-envelope", alt:"Two builders beside the pavilion as the screens, glazing and roof go into place"},
  {key:"04", name:"Light", title:"Leave a light on.", note:"The crew has gone. Two parents and their son arrive as the lights come on.", image:"04-complete", alt:"The completed pavilion with a father, mother and young son at the entrance"},
] as const;
type Scene = Awaited<ReturnType<typeof import("./ground-up-scene")["createGroundUpScene"]>>;
const cuts=[.22,.655,.905] as const;
const indexAt=(p:number)=>p>=cuts[2]?3:p>=cuts[1]?2:p>=cuts[0]?1:0;
const clamp=(p:number)=>Math.min(1,Math.max(0,p));
const arrow = <span aria-hidden="true">↗</span>;

function GroundUp(){
  const canvas=useRef<HTMLCanvasElement>(null);
  const travel=useRef<HTMLElement>(null);
  const stage=useRef<HTMLDivElement>(null);
  const output=useRef<HTMLSpanElement>(null);
  const bar=useRef<HTMLSpanElement>(null);
  const engine=useRef<Scene|null>(null);
  const snap=useRef<ReturnType<typeof makeGroundSnap>|null>(null);
  const progress=useRef(0);
  const caption=useRef<HTMLDivElement>(null);
  const [chapter,setChapter]=useState(0);
  const [ready,setReady]=useState(false);
  const [reduced,setReduced]=useState(()=>matchMedia("(prefers-reduced-motion: reduce)").matches);
  const phase=chapters[chapter];

  useEffect(()=>{
    const mq=matchMedia("(prefers-reduced-motion: reduce)");
    const onChange=()=>setReduced(mq.matches);
    mq.addEventListener("change",onChange);
    return ()=>mq.removeEventListener("change",onChange);
  },[]);

  useEffect(()=>{
    const section=travel.current!, panel=stage.current!;
    let lastChapter=-1, lastPercent=-1;
    const layers=Array.from(caption.current!.children) as HTMLElement[];
    const sync=(p:number)=>{
      progress.current=p;
      engine.current?.update(p);
      const i=indexAt(p), n=Math.round(p*100);
      if(i!==lastChapter){lastChapter=i;setChapter(i)}
      if(n!==lastPercent&&output.current){lastPercent=n;output.current.textContent=String(n).padStart(2,"0")+"%"}
      if(bar.current)bar.current.style.transform="scaleX("+p+")";
      // Overlay captions so wrapped text cannot reflow the canvas mid-build.
      for(let j=0;j<layers.length;j++){
        const lead=j===0?1:clamp((p-cuts[j-1]+.035)/.07);
        const leave=j===layers.length-1?0:clamp((p-cuts[j]+.035)/.07);
        const opacity=reduced?Number(i===j):lead*(1-leave);
        layers[j].style.opacity=String(opacity);
        layers[j].style.transform=reduced?"":("translateY("+((1-lead-leave)*17)+"px)");
      }
    };
    const stepper=makeGroundSnap(section,panel,reduced,sync);
    snap.current=stepper;
    const view=new ResizeObserver(()=>{engine.current?.resize();stepper.refresh()});
    view.observe(panel);
    return ()=>{stepper.dispose();snap.current=null;view.disconnect()};

  },[reduced]);

  useEffect(()=>{
    const el=canvas.current!;
    setReady(false);
    if(reduced)return;
    let live=true;
    const abort=new AbortController();
    const fallback=(e:Event)=>{e.preventDefault();setReady(false)};
    const syncSceneTheme=()=>engine.current?.setDark(document.documentElement.dataset.theme==="dark");
    window.addEventListener("kara-themechange",syncSceneTheme);
    el.addEventListener("webglcontextlost",fallback);
    import("./ground-up-scene").then(({createGroundUpScene})=>createGroundUpScene(el,abort.signal)).then(scene=>{
      if(!live){scene.dispose();return}
      engine.current=scene;syncSceneTheme();scene.resize();scene.update(progress.current);setReady(true);
    }).catch(()=>{if(live)setReady(false)});
    return ()=>{
      live=false;abort.abort();engine.current?.dispose();engine.current=null;
      window.removeEventListener("kara-themechange",syncSceneTheme);
      el.removeEventListener("webglcontextlost",fallback);
    };
  },[reduced]);

  function go(p:number){
    snap.current?.go(p);
  }

  return <>
    <main><section className="gu-travel" ref={travel} aria-label="Four stages of construction">
      <div className="gu-stage" ref={stage}>
        <header className="gu-header">
          <a className="gu-back" href="/"><img src="/mark.svg" width="24" height="24" alt=""/> Kara Design</a>
          <div className="gu-header-tools">
            <span className="gu-index">Field study <b>01</b></span>
            <ThemeToggle />
          </div>
        </header>
        <div className="gu-layout">
          <div className="gu-title">
            <p className="gu-label"><span className="gu-dot"/> KARA OBJECT STUDIES</p>
            <h1>From<br/> Ground <em>Up.</em></h1>
            <p className="gu-intro">A tropical pavilion, built with a scroll.</p>
          </div>
          <figure className="gu-board" data-render={ready?"3d":"still"}>
            <div className="gu-board-top gu-label"><span>AXONOMETRIC STUDY</span><span>FIG. {phase.key} / 04</span></div>
            <div className="gu-viewport">
              {!ready&&<img className="gu-still" src={"/art/ground-up/figures-"+phase.image+".webp"} alt={phase.alt} fetchPriority={chapter===0?"high":"auto"}/>}
              <canvas className="gu-canvas" ref={canvas} role="img" aria-label={phase.alt} aria-hidden={!ready} />
            </div>
            <figcaption className="gu-board-bottom gu-label"><span>TROPICAL PAVILION</span><span>CONCEPT MODEL</span></figcaption>
          </figure>
          <div className="gu-story" ref={caption}>
            {chapters.map((item,i)=><section key={item.key} className="gu-story-layer" aria-hidden={i!==chapter} aria-labelledby={"gu-step-"+item.key}>
              <span className="gu-label gu-step-number">STAGE {item.key} <span>/ 04</span></span>
              <h2 id={"gu-step-"+item.key}>{item.title}</h2>
              <p>{item.note}</p>
            </section>)}
          </div>
        </div>

        <div className="gu-controls">
          <div className="gu-progress" aria-hidden="true"><span className="gu-progress-fill" ref={bar}/></div>
          <nav className="gu-chapters" aria-label="Jump to construction stage">
            {chapters.map((item,i)=><button key={item.key} type="button" aria-current={i===chapter?"step":undefined} onClick={()=>go(i===0?.19:groundStops[i])}><span>{item.key}</span> {item.name}</button>)}
          </nav>
          <button className="gu-next" type="button" onClick={()=>go(chapter===3?0:groundStops[chapter+1])}><span>{chapter===3?"Back to ground":"Next stage"}</span> <span aria-hidden="true">{chapter===3?"↑":"↓"}</span></button>
          <span className="gu-percentage gu-label" ref={output} aria-hidden="true">00%</span>
        </div>
      </div>
    </section></main>
    <footer className="gu-footer"><span>From Ground Up · Kara Design</span><a href="/">Back to studio {arrow}</a></footer>
  </>;
}

installFieldTransition();
flushSync(()=>createRoot(document.getElementById("ground-root")!).render(<GroundUp/>));
playFieldArrival();