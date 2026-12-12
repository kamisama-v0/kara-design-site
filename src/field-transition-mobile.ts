import {gsap} from "gsap";

const transferKey = "kara-field-plate";
type Plate = {x:number;y:number;w:number;h:number;time:number};
const prefersMobileMotion = () => matchMedia("(pointer: coarse) and (prefers-reduced-motion: no-preference)").matches;

// Record the tapped plate, but let the browser handle the document navigation.
export function rememberFieldPlate() {
  document.addEventListener("click", (event) => {
    if (!prefersMobileMotion() || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        !(event.target instanceof Element)) return;
    const link=event.target.closest<HTMLAnchorElement>("#from-ground-up-study a");
    const plate=link?.closest("article")?.querySelector(".ground-study-plate");
    if (!link || !plate || link.target || link.origin !== location.origin ||
        link.pathname !== "/from-ground-up/") return;
    const {left:x,top:y,width:w,height:h}=plate.getBoundingClientRect();
    if (w<1 || h<1) return;
    const from:Plate={x,y,w,h,time:Date.now()};
    try { sessionStorage.setItem(transferKey,JSON.stringify(from)); } catch { /* Navigate as usual. */ }
  });
}

// Mobile Chromium may not produce an old snapshot on tap. Recreate just the plate's travel.
export function playFieldArrival() {
  let from:Plate;
  try {
    const value=sessionStorage.getItem(transferKey);
    sessionStorage.removeItem(transferKey);
    if (!value || !prefersMobileMotion()) return;
    from=JSON.parse(value) as Plate;
  } catch { return; }
  const now=Date.now();
  if (performance.getEntriesByType("navigation").some(e=>(e as PerformanceNavigationTiming).type!=="navigate") ||
      !document.referrer || new URL(document.referrer).origin!==location.origin ||
      new URL(document.referrer).pathname!=="/" ||
      !from || ![from.x,from.y,from.w,from.h,from.time].every(Number.isFinite) ||
      from.w<1 || from.h<1 || now-from.time>5000 || now<from.time) return;
  const board=document.querySelector<HTMLElement>(".gu-board");
  if (!board) return;
  const to=board.getBoundingClientRect();
  if (to.width<1 || to.height<1) return;
  const root=document.documentElement;
  root.dataset.fieldMobileArrival="";
  const copy=document.querySelectorAll(".gu-title, .gu-story, .gu-controls");
  const fromY=Math.max(-from.h*.55,Math.min(innerHeight-from.h*.38,from.y));
  const context=gsap.context(() => {
    gsap.timeline({onComplete:()=>{delete root.dataset.fieldMobileArrival;},
      onInterrupt:()=>{delete root.dataset.fieldMobileArrival;}})
      .fromTo(board,{x:from.x-to.left,y:fromY-to.top,
        scaleX:Math.min(1.08,from.w/to.width),scaleY:Math.min(1.08,from.h/to.height),
        transformOrigin:"0 0",opacity:.76},
      {x:0,y:0,scaleX:1,scaleY:1,opacity:1,duration:.53,ease:"power3.out",clearProps:"transform,transformOrigin,opacity"},0)
      .fromTo(copy,{opacity:.16,y:7},{opacity:1,y:0,duration:.41,ease:"power2.out",clearProps:"transform,opacity"},.09);
  });
  window.addEventListener("pagehide",()=>context.revert(),{once:true});
}
