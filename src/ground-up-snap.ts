import {gsap} from "gsap";

const clamp=(v:number)=>Math.min(1,Math.max(0,v));
export const groundStops=[0,.50,.81,1] as const;
const timings=[1.65,2.1,2.16] as const;
// Solve x(s)=time, then use the cubic y(s) as GSAP's progress function.
function bezier(x1:number,y1:number,x2:number,y2:number){
  const value=(s:number,a:number,b:number)=>3*(1-s)*(1-s)*s*a+3*(1-s)*s*s*b+s*s*s;
  return (time:number)=>{
    if(time<=0||time>=1)return clamp(time);
    let lo=0,hi=1;
    for(let i=0;i<17;i++){
      const s=(lo+hi)/2;
      if(value(s,x1,x2)<time)lo=s;else hi=s;
    }
    return value((lo+hi)/2,y1,y2);
  };
}
export const groundEaseOut=bezier(0,0,.58,1); // Playground / Tween / Ease Out
const lightEase=bezier(.28,.19,.53,1); // more travel time for dusk, then settle gently
// A page's position is independent of how much construction happens on that page.
export function groundProgress(page:number){
  const p=Math.max(0,Math.min(groundStops.length-1,page));
  const i=Math.min(groundStops.length-2,Math.floor(p));
  return groundStops[i]+(groundStops[i+1]-groundStops[i])*(p-i);
}
function pageAt(progress:number){
  const p=clamp(progress);
  const i=groundStops.slice(1).findIndex(end=>p<=end);
  return i+clamp((p-groundStops[i])/(groundStops[i+1]-groundStops[i]));
}

export function makeGroundSnap(section:HTMLElement,panel:HTMLElement,reduced:boolean,sync:(p:number)=>void){
  const finalPage=groundStops.length-1;
  let tween:gsap.core.Tween|undefined;
  let lastWheel=-Infinity, claimed=false, wheelSize=0, wheelDir=0;
  let top=0, pageHeight=1;
  const read=()=> (window.scrollY-top)/pageHeight;
  const syncScroll=()=>{if(!tween)sync(groundProgress(read()))};
  const refresh=()=>{
    top=window.scrollY+section.getBoundingClientRect().top;
    pageHeight=Math.max(1,(section.offsetHeight-panel.offsetHeight)/finalPage);
    syncScroll();
  };
  function go(progress:number){
    tween?.kill();
    tween=undefined;
    const to=pageAt(progress), from=read();
    const write=(page:number)=>{
      window.scrollTo({top:top+pageHeight*page,behavior:"instant"});
      sync(groundProgress(page));
    };
    if(reduced||Math.abs(to-from)*pageHeight<1){write(to);return}
    const direction=Math.sign(to-from);
    // Each adjacent chapter has its own duration. A direct jump still plays the
    // intermediate build cues, without requiring three full-length transitions.
    const band=Math.min(finalPage-1,Math.max(0,Math.floor(direction>0?from+.02:from-.02)));
    const duration=from>finalPage&&to===finalPage?.36:Math.min(3.15,timings[band]*Math.max(.55,Math.abs(to-from)));
    const playhead={page:from};
    const ease=band===1?"sine.inOut":band===2?lightEase:groundEaseOut;
    tween=gsap.to(playhead,{page:to,duration,ease,
      onUpdate:()=>write(playhead.page),
      onComplete:()=>{write(to);tween=undefined}
    });
  }
  function step(direction:number){
    const page=read();
    if(page>finalPage+.006)return direction<0&&page<finalPage+.5?groundStops[finalPage]:undefined;
    if(page<-.006)return undefined;
    const dest=direction>0?Math.floor(page+.014)+1:Math.ceil(page-.014)-1;
    return groundStops[dest];
  }
  function onWheel(e:WheelEvent){
    if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||Math.abs(e.deltaY)<=Math.abs(e.deltaX)||!e.deltaY)return;
    const now=e.timeStamp,dir=Math.sign(e.deltaY),size=Math.abs(e.deltaY),gap=now-lastWheel;
    const sameGesture=gap<185||(dir===wheelDir&&size<wheelSize*.82&&gap<520);
    lastWheel=now;wheelSize=size;wheelDir=dir;
    if(tween || (sameGesture&&claimed)){e.preventDefault();claimed=true;return}
    const next=step(dir);
    claimed=next!==undefined;
    if(next===undefined)return;
    e.preventDefault();go(next);
  }
  const board=panel.querySelector(".gu-board");
  let touch:{x:number;y:number;claimed:boolean}|null=null;
  const start=(e:TouchEvent)=>{
    const t=e.touches[0];
    touch=e.touches.length===1?{x:t.clientX,y:t.clientY,claimed:false}:null;
  };
  const move=(e:TouchEvent)=>{
    if(!touch||e.touches.length!==1){touch=null;return}
    if(touch.claimed||tween){if(e.cancelable)e.preventDefault();touch.claimed=true;return}
    const t=e.touches[0],dy=touch.y-t.clientY,dx=t.clientX-touch.x;
    if(Math.abs(dy)<13||Math.abs(dy)<Math.abs(dx)*1.4||!e.cancelable)return;
    const next=step(Math.sign(dy));
    if(next===undefined){touch=null;return}
    e.preventDefault();touch.claimed=true;go(next);
  };
  const end=()=>{touch=null};
  const key=(e:KeyboardEvent)=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||e.target instanceof HTMLElement&&e.target.closest("button,input,textarea,select,[contenteditable]"))return;
    if(["Home","End"].includes(e.key)){tween?.kill();tween=undefined;claimed=false;return}
    if(!["ArrowDown","ArrowUp","PageDown","PageUp"," "].includes(e.key))return;
    const next=step(e.key.endsWith("Up")||(e.key===" "&&e.shiftKey)?-1:1);
    if(tween||next!==undefined){e.preventDefault();if(!tween&&!e.repeat&&next!==undefined)go(next)}
  };
  window.addEventListener("scroll",syncScroll,{passive:true});
  window.addEventListener("resize",refresh,{passive:true});
  refresh();
  if(!reduced){
    window.addEventListener("wheel",onWheel,{passive:false});
    window.addEventListener("keydown",key);
    board?.addEventListener("touchstart",start as EventListener,{passive:true});
    board?.addEventListener("touchmove",move as EventListener,{passive:false});
    board?.addEventListener("touchend",end,{passive:true});
    board?.addEventListener("touchcancel",end,{passive:true});
  }
  return {go,refresh,dispose(){
    tween?.kill();
    window.removeEventListener("scroll",syncScroll);window.removeEventListener("resize",refresh);
    window.removeEventListener("wheel",onWheel);window.removeEventListener("keydown",key);
    board?.removeEventListener("touchstart",start as EventListener);board?.removeEventListener("touchmove",move as EventListener);
    board?.removeEventListener("touchend",end);board?.removeEventListener("touchcancel",end);
  }};
}
