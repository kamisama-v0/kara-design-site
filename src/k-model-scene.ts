import {Box3, CanvasTexture, DirectionalLight, Group, HemisphereLight, Material, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SRGBColorSpace, Texture, Vector3, WebGLRenderer, ACESFilmicToneMapping, type Object3D} from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";

export type KView={orbit:(yaw:number,pitch:number)=>void;hover:(x:number,y:number)=>void;reset:()=>void;dispose:()=>void};
const file="/art/kara-k.glb";
const home={yaw:.33,pitch:.13};
const clamp=(v:number,l:number,h:number)=>Math.max(l,Math.min(h,v));

function release(root:Object3D) {
  const materials=new Set<Material>(), textures=new Set<Texture>();
  root.traverse(obj=>{
    if(!(obj instanceof Mesh))return;
    obj.geometry?.dispose();
    for(const m of (Array.isArray(obj.material)?obj.material:[obj.material])) {
      if(!m || materials.has(m))continue;
      materials.add(m);
      for(const prop of Object.values(m))if(prop instanceof Texture)textures.add(prop);
    }
  });
  for(const m of materials)m.dispose();
  for(const t of textures){t.dispose();if(typeof ImageBitmap!=="undefined" && t.image instanceof ImageBitmap)t.image.close()}
}

// Use the browser's own cache and AbortSignal; the GLB is self-contained.
export async function mountK(canvas:HTMLCanvasElement,signal:AbortSignal):Promise<KView>{
  signal.throwIfAborted();
  const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));
  renderer.outputColorSpace=SRGBColorSpace;
  renderer.toneMapping=ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.02;
  renderer.setClearColor(0x101110,0);
  const scene=new Scene(),camera=new PerspectiveCamera(31,1,.01,64);
  const target=new Vector3(0,1.41,0);
  let width=2.32,depth=.7, yaw=home.yaw,pitch=home.pitch, frame=0,disposed=false;
  const hoverMotion=matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");
  const lean={yaw:0,pitch:0,goalYaw:0,goalPitch:0,velYaw:0,velPitch:0};
  let springTime=0;
  const clearLean=()=>{
    lean.yaw=lean.pitch=lean.goalYaw=lean.goalPitch=lean.velYaw=lean.velPitch=0;
    springTime=0;
  };
  let refreshPreference:()=>void=()=>{};
  let env:ReturnType<PMREMGenerator["fromScene"]>|undefined;
  let resize:ResizeObserver|undefined;
  const dispose=()=>{
    if(disposed)return;disposed=true;
    cancelAnimationFrame(frame);resize?.disconnect();hoverMotion.removeEventListener("change",refreshPreference);
    release(scene);env?.dispose();renderer.dispose();
    if(!renderer.getContext().isContextLost())renderer.forceContextLoss();
  };
  try {
    const response=await fetch(file,{signal});
    if(!response.ok)throw Error("Model asset not found");
    const data=await response.arrayBuffer();
    signal.throwIfAborted();
    const gltf=await new GLTFLoader().parseAsync(data,"/art/");
    const sculpture=gltf.scene;
    // Register ownership before any operation that may throw.
    const stand=new Group();stand.add(sculpture);scene.add(stand);
    signal.throwIfAborted();
    const bounds=new Box3().setFromObject(sculpture);
    const span=bounds.getSize(new Vector3()),center=bounds.getCenter(new Vector3());
    if(!(span.y>0&&span.x>0&&span.z>0))throw Error("Invalid model bounds");
    const factor=2.8/span.y;
    stand.scale.setScalar(factor);
    sculpture.position.x-=center.x;sculpture.position.y-=bounds.min.y;sculpture.position.z-=center.z;
    width=span.x*factor;depth=span.z*factor;
    const room=new RoomEnvironment(),pmrem=new PMREMGenerator(renderer);
    try {env=pmrem.fromScene(room,.03,.1,40,{size:128});scene.environment=env.texture;scene.environmentIntensity=.76}
    finally{room.dispose();pmrem.dispose()}
    scene.add(new HemisphereLight(0xf8f6e9,0x505741,1.05));
    const key=new DirectionalLight(0xfff3df,2.35);key.position.set(-3,5,4);scene.add(key);
    const rim=new DirectionalLight(0xeaffdb,2.65);rim.position.set(2.6,3.5,-4);scene.add(rim);
    const fill=new DirectionalLight(0xc6d3de,1.35);fill.position.set(4,1,2);scene.add(fill);
    const shadow=document.createElement("canvas");shadow.width=shadow.height=128;
    const ctx=shadow.getContext("2d");
    if(ctx){
      const g=ctx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,"rgba(0,0,0,0.75)");g.addColorStop(.48,"rgba(0,0,0,.48)");g.addColorStop(1,"transparent");
      ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
      const mat=new MeshBasicMaterial({map:new CanvasTexture(shadow),transparent:true,depthWrite:false});
      const pl=new Mesh(new PlaneGeometry(width*1.32,Math.max(depth*2.5,.85)),mat);
      pl.rotation.x=-Math.PI/2;pl.position.y=-.008;scene.add(pl);
    }
    let lastWidth=0,lastHeight=0;
    function animateLean(now:number){
      const dt=springTime?clamp((now-springTime)/1000,.001,.025):1/60;
      const stiffness=125,damping=17;
      lean.velYaw+=((lean.goalYaw-lean.yaw)*stiffness-lean.velYaw*damping)*dt;
      lean.velPitch+=((lean.goalPitch-lean.pitch)*stiffness-lean.velPitch*damping)*dt;
      lean.yaw+=lean.velYaw*dt;lean.pitch+=lean.velPitch*dt;
      const moving=Math.abs(lean.goalYaw-lean.yaw)+Math.abs(lean.goalPitch-lean.pitch)>.0003 ||
        Math.abs(lean.velYaw)+Math.abs(lean.velPitch)>.002;
      if(moving){springTime=now;draw()}
      else{lean.yaw=lean.goalYaw;lean.pitch=lean.goalPitch;lean.velYaw=lean.velPitch=0;springTime=0}
    }
    function render(now=performance.now()){
      frame=0;if(disposed)return;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      animateLean(now);
      const viewYaw=yaw+lean.yaw,viewPitch=pitch+lean.pitch;
      if(lastWidth!==w||lastHeight!==h){renderer.setSize(w,h,false);camera.aspect=w/h;lastWidth=w;lastHeight=h}
      // Leave breathing room for the lower foot as the oblique face approaches the lens.
      const extent=Math.max(3.78+.36*Math.abs(Math.sin(viewYaw-home.yaw)),Math.hypot(width,depth)*1.32/camera.aspect);
      const r=extent/(2*Math.tan(camera.fov*Math.PI/360));
      camera.position.set(Math.sin(viewYaw)*Math.cos(viewPitch)*r,target.y+Math.sin(viewPitch)*r,Math.cos(viewYaw)*Math.cos(viewPitch)*r);
      camera.lookAt(target);camera.updateProjectionMatrix();renderer.render(scene,camera);
      canvas.dataset.orbitYaw=yaw.toFixed(5);canvas.dataset.orbitPitch=pitch.toFixed(5);
      canvas.dataset.hoverYaw=lean.yaw.toFixed(5);canvas.dataset.hoverPitch=lean.pitch.toFixed(5);
    }
    function draw(){if(!disposed&&!frame)frame=requestAnimationFrame(render)}
    refreshPreference=()=>{clearLean();draw()};
    hoverMotion.addEventListener("change",refreshPreference);
    render();resize=new ResizeObserver(draw);resize.observe(canvas);
    return {dispose,orbit(dx,dy){yaw+=dx;pitch=clamp(pitch+dy,-.035,.64);draw()},
      hover(x,y){
        if(!hoverMotion.matches)return;
        lean.goalYaw=clamp(x,-1,1)*.19;
        lean.goalPitch=clamp(y,-1,1)*.095;
        draw();
      },
      reset(){clearLean();yaw=home.yaw;pitch=home.pitch;draw()}};
  } catch(e){dispose();throw e}
}

