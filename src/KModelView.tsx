import {useEffect,useRef,useState} from "react";
import type {KView} from "./k-model-scene";
import "./model-view.css";

export type ModelState = "loading" | "ready" | "fallback";

export function KModelView({onState}:{onState:(state:ModelState)=>void}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const view=useRef<KView|null>(null);
  const [status,setStatus]=useState<ModelState>("loading");
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    const el=canvas.current!;
    let live=true;
    const controller=new AbortController();
    function state(next:ModelState){if(live){setStatus(next);onState(next)}}
    state("loading");
    const lost=(event:Event)=>{event.preventDefault();controller.abort();view.current?.dispose();view.current=null;state("fallback")};
    el.addEventListener("webglcontextlost",lost);
    import("./k-model-scene").then(async mod=>{
      if(!live)return;
      const v=await mod.mountK(el,controller.signal);
      if(!live || controller.signal.aborted){v.dispose();return}
      view.current=v;state("ready");
      if(document.activeElement?.hasAttribute("data-mode3d"))el.focus({preventScroll:true});
    }).catch(()=>{if(!controller.signal.aborted)state("fallback")});
    return ()=>{live=false;el.removeEventListener("webglcontextlost",lost);controller.abort();view.current?.dispose();view.current=null};
  },[attempt,onState]);
  const [dragging,setDragging]=useState(false);
  const pointer=useRef<{id:number,x:number,y:number,active:boolean}|null>(null);
  const release=(e:React.PointerEvent<HTMLCanvasElement>)=>{
    if(!pointer.current||e.pointerId!==pointer.current.id)return;
    pointer.current=null;setDragging(false);
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const follow=(e:React.PointerEvent<HTMLCanvasElement>)=>{
    if(e.pointerType!=="mouse"||e.buttons!==0||pointer.current||!view.current)return;
    const box=e.currentTarget.getBoundingClientRect();
    if(box.width&&box.height)view.current.hover(
      (e.clientX-box.left)/box.width*2-1,1-(e.clientY-box.top)/box.height*2
    );
  };
  const hint="Drag to rotate. Use left and right arrow keys to turn, up and down to tilt, or Home to reset.";
  return <div className="model-view" data-state={status} data-dragging={dragging}>
    <canvas key={attempt} ref={canvas} tabIndex={status==="ready"?0:-1} role="img" aria-label="Rotatable three-dimensional Kara K sculpture" aria-describedby="orbit-help"
      onKeyDown={e=>{
        if(!view.current)return;
        const delta:Record<string,[number,number]>={ArrowLeft:[-.18,0],ArrowRight:[.18,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]};
        if(e.key==="Home"){e.preventDefault();view.current.reset()}
        else if(delta[e.key]){e.preventDefault();view.current.hover(0,0);view.current.orbit(...delta[e.key])}
      }}
      onPointerEnter={follow}
      onPointerLeave={()=>view.current?.hover(0,0)}
      onPointerDown={e=>{
        if(status!=="ready"||!e.isPrimary||e.button!==0)return;
        view.current?.hover(0,0);
        pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY,active:e.pointerType!=="touch"};
        if(e.pointerType!=="touch"){e.currentTarget.setPointerCapture(e.pointerId);setDragging(true)}
      }}
      onPointerMove={e=>{
        const p=pointer.current;
        if(!p){follow(e);return}
        if(!e.isPrimary||e.pointerId!==p.id||!view.current)return;
        const dx=e.clientX-p.x,dy=e.clientY-p.y;
        if(!p.active){
          if(Math.max(Math.abs(dx),Math.abs(dy))<6)return;
          if(Math.abs(dy)>Math.abs(dx)){pointer.current=null;return}
          p.active=true;e.currentTarget.setPointerCapture(e.pointerId);setDragging(true);
        }
        // Rotate around the sculpture, with no wheel interception or scroll lock.
        const k=5.8/Math.max(280,e.currentTarget.clientWidth);
        view.current.orbit(-dx*k,dy*k*.55);p.x=e.clientX;p.y=e.clientY;
      }} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}/>
    <span className="model-sr" id="orbit-help">{hint}</span>
    <div role="status" className="model-message">
      {status==="loading"?"Opening 3D study…":status==="fallback"?<>3D unavailable. Showing the still image. <button type="button" onClick={()=>setAttempt(n=>n+1)}>Retry</button></>:null}
    </div>
    {status==="ready"&&<div className="model-tools" role="group" aria-label="Rotate model">
      <button type="button" aria-label="Turn left" title="Turn left" onClick={()=>view.current?.orbit(-Math.PI/8,0)}>←</button>
      <button type="button" aria-label="Reset 3D view" title="Reset view" onClick={()=>view.current?.reset()}>↺</button>
      <button type="button" aria-label="Turn right" title="Turn right" onClick={()=>view.current?.orbit(Math.PI/8,0)}>→</button>
    </div>}
  </div>;
}

