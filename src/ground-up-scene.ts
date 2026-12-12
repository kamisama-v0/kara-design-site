import {
  ACESFilmicToneMapping, Box3, BufferGeometry, Color, DirectionalLight, Group, HemisphereLight,
  Material, Matrix4, Mesh, MeshStandardMaterial, Object3D, OrthographicCamera, PCFShadowMap,
  PlaneGeometry, PMREMGenerator, PointLight, Scene, ShadowMaterial, SRGBColorSpace, Texture,
  Vector3, WebGLRenderer, type WebGLRenderTarget,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {makeGroundUpPeople} from "./ground-up-people";

export type GroundUpScene = {
  update(progress: number): void;
  setDark(value: boolean): void;
  resize(): void;
  dispose(): void;
};

const FILE = "/art/ground-up/house.glb";
const bandNames = ["Foundation", "Frame", "Envelope", "Roof", "Finish"] as const;
type Band = typeof bandNames[number];
type Movement = "foot" | "rise" | "seat" | "panel" | "finish";
type Cue = readonly [number, number, Movement];
const clamp = (p: number) => Math.min(1, Math.max(0, p));
const smooth = (p: number) => p * p * (3 - 2 * p);
const fraction = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

function cue(band: Band, name: string): Cue {
  if (band === "Foundation") {
    if (/foot|pad|pier|pile/i.test(name)) return [.012,.116,"foot"];
    if (/curb|kerb|edge|step/i.test(name)) return [.061,.171,"foot"];
    return [.091,.222,"foot"];
  }
  if (band === "Frame") {
    if (/column|post|stanchion/i.test(name)) return [.221,.347,"rise"];
    if (/joist|purlin|rafter|brac/i.test(name)) return [.382,.50,"seat"];
    return [.319,.449,"seat"];
  }
  if (band === "Envelope") {
    if (/glass|glaz/i.test(name)) return [.609,.745,"panel"];
    if (/screen|slat|fin_|louvr|louver/i.test(name)) return [.552,.706,"rise"];
    if (/fitting|hinge|trim|rail|handle/i.test(name)) return [.653,.762,"panel"];
    return [.504,.647,"rise"];
  }
  if (band === "Roof") {
    if (/edge|cap|fascia/i.test(name)) return [.712,.81,"seat"];
    return [.658,.775,"seat"];
  }
  return [.81,.949,"finish"];
}

type Member = {
  node: Object3D;
  local: Matrix4;
  world: Matrix4;
  parentInv: Matrix4;
  pivot: Vector3;
  size: Vector3;
  order: number;
  start: number;
  end: number;
  mode: Movement;
  last: number;
};
function buildSequence(model: Object3D): Member[] {
  model.updateMatrixWorld(true);
  const list: Member[] = [];
  for (const name of bandNames) {
    const group = model.getObjectByName(name);
    if (!group) throw new Error("House model is missing the " + name + " assembly");
    const buckets = new Map<string, Member[]>();
    const nodes = group instanceof Mesh ? [group] : group.children;
    for (const node of nodes) {
      const bounds = new Box3().setFromObject(node, true);
      if (bounds.isEmpty() || !node.parent) continue;
      const center = bounds.getCenter(new Vector3()), size = bounds.getSize(new Vector3());
      const [start, end, mode] = cue(name, node.name);
      // Geometry can sit in transformed Blender export frames. Cache both spaces so that
      // vertical assembly is always world-Y and renders identically in either direction.
      const item: Member = {
        node, local: node.matrix.clone(), world: node.matrixWorld.clone(),
        parentInv: node.parent.matrixWorld.clone().invert(),
        pivot: new Vector3(center.x, bounds.min.y, center.z), size, order: center.z + .35 * center.x,
        start, end, mode, last: -1,
      };
      node.matrixAutoUpdate = false;
      const key = start + ":" + end;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key)!.push(item);
    }
    for (const items of buckets.values()) {
      items.sort((a,b) => a.order - b.order || a.node.name.localeCompare(b.node.name));
      for (let i=0; i<items.length; i++) {
        const item = items[i], span = item.end - item.start;
        if (items.length > 1) {
          const stagger = span * .43;
          item.start += stagger * i / (items.length - 1);
          item.end = item.start + span - stagger;
        }
        list.push(item);
      }
    }
  }
  if (!model.getObjectByName("Site") || !list.length) throw new Error("Invalid house model");
  return list;
}

function release(root: Object3D) {
  const geometries = new Set<BufferGeometry>(), materials = new Set<Material>(), textures = new Set<Texture>();
  root.traverse(o => {
    if (!(o instanceof Mesh)) return;
    geometries.add(o.geometry);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m);
  });
  for (const m of materials) {
    for (const v of Object.values(m)) if (v instanceof Texture) textures.add(v);
    m.dispose();
  }
  for (const g of geometries) g.dispose();
  for (const t of textures) {
    t.dispose();
    if (typeof ImageBitmap !== "undefined" && t.image instanceof ImageBitmap) t.image.close();
  }
}

export async function createGroundUpScene(canvas: HTMLCanvasElement, signal?: AbortSignal): Promise<GroundUpScene> {
  signal?.throwIfAborted();
  const renderer = new WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:"high-performance"});
  const gl=renderer.getContext(), debug=gl.getExtension("WEBGL_debug_renderer_info");
  const gpu=String(gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER));
  const software=/swiftshader|llvmpipe|software|basic render/i.test(gpu);
  renderer.setClearColor(0xf2efe7,0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.transmissionResolutionScale = software?.28:.4;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene(), cam = new OrthographicCamera(-1,1,1,-1,.1,100);
  const container = new Group();
  scene.add(container);
  const hemi = new HemisphereLight(0xfff7eb,0xb4ad98,1.42);
  const key = new DirectionalLight(0xffefcf,2.55);
  key.position.set(-6.5,11,8.5);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(software?512:1024);
  key.shadow.autoUpdate=false;
  key.shadow.needsUpdate=true;
  Object.assign(key.shadow.camera,{left:-9.5,right:9.5,top:9,bottom:-9,near:1,far:36});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -.00017;
  key.shadow.normalBias = .014;
  key.shadow.radius = 2.1;
  key.shadow.intensity = .85;
  const bounce = new DirectionalLight(0xe6eff4,.65);
  bounce.position.set(5,4,-5);
  const interior = new PointLight(0xffb374,0,7.5,2);
  scene.add(hemi,key,bounce,interior);
  const floor = new Mesh(new PlaneGeometry(55,55),new ShadowMaterial({color:0x4b4941,opacity:.21,depthWrite:false}));
  floor.rotation.x = -Math.PI/2;
  floor.receiveShadow = true;
  scene.add(floor);

  let env: WebGLRenderTarget | undefined, observer: ResizeObserver | undefined;
  let dark = document.documentElement.dataset.theme==="dark", dead = false, raf = 0, w = -1, h = -1, dpr = -1;
  let visibleObserver: IntersectionObserver | undefined, idleTimer = 0;
  let onVisibility: (()=>void) | undefined;
  function dispose() {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf); clearTimeout(idleTimer); observer?.disconnect(); visibleObserver?.disconnect();
    if(onVisibility)document.removeEventListener("visibilitychange",onVisibility);
    canvas.removeEventListener("webglcontextlost",onLost);
    signal?.removeEventListener("abort",onAbort);
    scene.environment = null; env?.dispose(); key.shadow.dispose();
    release(scene); renderer.dispose();
    // Keep the canvas context reusable if the user toggles reduced motion on and off.
  }
  function onLost(){dead || dispose()}
  function onAbort(){dispose()}
  canvas.addEventListener("webglcontextlost",onLost);
  try {
    const response = await fetch(FILE, {signal});
    if (!response.ok) throw new Error("Could not load the architectural model");
    const bytes = await response.arrayBuffer();
    signal?.throwIfAborted();
    const data = await new GLTFLoader().parseAsync(bytes,"/art/ground-up/");
    container.add(data.scene);
    if (dead) { release(data.scene); throw new Error("WebGL context lost during model load"); }
    signal?.throwIfAborted();
    const model = data.scene;
    const bounds = new Box3().setFromObject(model,true);
    const members = buildSequence(model);
    const people=makeGroundUpPeople(); container.add(people.group);
    const center = bounds.getCenter(new Vector3()), dims = bounds.getSize(new Vector3());
    if (Math.min(dims.x,dims.y,dims.z) <= 0) throw new Error("Empty architectural model");
    floor.position.y = bounds.min.y - .018;
    interior.position.set(center.x-.6,bounds.min.y+dims.y*.6,center.z+.45);
    const warm = new Map<MeshStandardMaterial,number>();
    model.traverse(node => {
      if(node.matrixAutoUpdate){node.updateMatrix();node.matrixAutoUpdate=false}
      if (!(node instanceof Mesh)) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      node.receiveShadow = true;
      node.castShadow = !mats.every(m => m.transparent || /glass|glazing/i.test(m.name));
      for (const m of mats) if (m instanceof MeshStandardMaterial && /^glow/i.test(m.name)) warm.set(m, Math.max(1,m.emissiveIntensity));
    });
    // The one small reflection map is for timber satin and glaze, not for the background.
    const room = new RoomEnvironment(), pmrem = new PMREMGenerator(renderer);
    try { env = pmrem.fromScene(room,.035,.1,45,{size:64}); }
    finally { room.dispose(); pmrem.dispose(); }
    scene.environment = env.texture;
    scene.environmentIntensity = .48;

    const delta = new Matrix4(), offset = new Matrix4();
    const daySky = new Color(0xfff7eb), eveningSky = new Color(0xe1e7ee);
    const daySun = new Color(0xffefcf), eveningSun = new Color(0xffd29c);
    const corners: Vector3[] = [];
    for(const x of [bounds.min.x,bounds.max.x]) for(const y of [bounds.min.y,bounds.max.y]) for(const z of [bounds.min.z,bounds.max.z]) corners.push(new Vector3(x,y,z));
    const right = new Vector3(), up = new Vector3(), target = center.clone();
    let progress = 0, changedAt=performance.now(), onScreen=true;
    let shadowAt=-Infinity, shadowP=-1, frame=0;
    let layoutDirty=true, cameraAspect=0, cameraTurn=-1;
    function refreshVisibility(){
      clearTimeout(idleTimer);
      if(onScreen&&!document.hidden){changedAt=performance.now();queue()}
    }
    onVisibility=refreshVisibility;
    document.addEventListener("visibilitychange",refreshVisibility);
    visibleObserver=new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;refreshVisibility()},{threshold:.06});
    visibleObserver.observe(canvas);
    function draw() {
      raf = 0;
      if (dead || document.hidden || !onScreen || renderer.getContext().isContextLost()) return;
      clearTimeout(idleTimer);
      const width = layoutDirty ? canvas.clientWidth : w, height = layoutDirty ? canvas.clientHeight : h;
      layoutDirty=false;
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, software?.74:width<620?1.5:1.28, Math.sqrt((software?320000:1080000)/(width*height)));
      if (w!==width || h!==height || Math.abs(ratio-dpr)>.001) {
        renderer.setPixelRatio(ratio); renderer.setSize(width,height,false);
        w=width; h=height; dpr=ratio;
      }
      const p = progress, dusk = smooth(fraction(p,.878,1));
      for (const m of members) {
        const local = fraction(p,m.start,m.end);
        if (m.last === local) continue;
        m.last = local;
        m.node.visible = local > .001;
        if (!m.node.visible) continue;
        if (local === 1) { m.node.matrix.copy(m.local); m.node.matrixWorldNeedsUpdate=true; continue; }
        const t=smooth(local), q=1-t;
        let sy=1, sx=1, sz=1, y=0;
        // Most movement is inside the final footprint: grow from the footing or
        // register the part a short distance above the joint, never fly across the site.
        if (m.mode === "rise") sy = Math.max(.003,t);
        else if (m.mode === "foot") { sy=.07+.93*t; sx=.89+.11*t; sz=sx; y=-.055*q; }
        else if (m.mode === "seat") { y=(.12+Math.min(.5,m.size.y*.5))*q; sy=.07+.93*t; }
        else if (m.mode === "panel") { sy=Math.max(.005,t); y=.045*q; }
        else { sy=.12+.88*t; sx=.75+.25*t; sz=sx; }
        delta.makeScale(sx,sy,sz);
        delta.setPosition(m.pivot.x*(1-sx),m.pivot.y*(1-sy)+y,m.pivot.z*(1-sz));
        offset.multiplyMatrices(m.parentInv,delta).multiply(m.world);
        m.node.matrix.copy(offset); m.node.matrixWorldNeedsUpdate=true;
      }
      for (const [m,intensity] of warm) m.emissiveIntensity = intensity * (.03 + .97*dusk);
      hemi.color.copy(daySky).lerp(eveningSky,dusk);
      hemi.intensity = 1.42-.2*dusk+(dark ? .16 : 0);
      key.color.copy(daySun).lerp(eveningSun,dusk);
      key.intensity = 2.55-.48*dusk;
      bounce.intensity = dark ? .94 : .65;
      floor.material.color.setHex(dark?0x101615:0x4b4941);
      floor.material.opacity = dark ? .42 : .21;
      interior.intensity = 12*dusk;
      // Constant-scale axonometry until the short concluding reveal. Use final bounds
      // throughout so that the first pier doesn't zoom to the size of the whole building.
      const turn = smooth(fraction(p,.81,1));
      const aspect=width/height;
      if(aspect!==cameraAspect||turn!==cameraTurn){
        cameraAspect=aspect; cameraTurn=turn;
        const yaw=(40.9-8.2*turn)*Math.PI/180;
        const elevation=(28.9-5.8*turn)*Math.PI/180;
        const distance = 30;
        cam.position.set(target.x+Math.sin(yaw)*Math.cos(elevation)*distance,
          target.y+Math.sin(elevation)*distance,target.z+Math.cos(yaw)*Math.cos(elevation)*distance);
        cam.lookAt(target); cam.updateMatrixWorld();
        right.setFromMatrixColumn(cam.matrixWorld,0); up.setFromMatrixColumn(cam.matrixWorld,1);
        let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
        const cx=target.dot(right), cy=target.dot(up);
        for (const c of corners) {
          const x=c.dot(right)-cx,y=c.dot(up)-cy;
          minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
        }
        const halfH=Math.max((maxY-minY)*.535,(maxX-minX)*.548/aspect)*(1-.018*turn);
        cam.left=-halfH*aspect;cam.right=halfH*aspect;cam.top=halfH;cam.bottom=-halfH;cam.updateProjectionMatrix();
      }
      const stillFor=performance.now()-changedAt;
      const cast=people.update(p,Math.max(0,(stillFor-570)/1000),cam.position);
      const now=performance.now();
      // Geometry drives shadow refresh while building; existing shadows are reused between frames.
      if((Math.abs(p-shadowP)>.003&&now-shadowAt>(software?93:44))||(shadowP!==p&&now-shadowAt>95)||((cast.crew||cast.settled)&&now-shadowAt>(software?145:98))){
        key.shadow.needsUpdate=true;shadowP=p;shadowAt=now;
      }
      renderer.render(scene,cam);
      canvas.dataset.sceneFrame=String(++frame);
      canvas.dataset.crew=String(cast.crew); canvas.dataset.family=String(cast.family);
      canvas.dataset.crewPose=cast.pose; canvas.dataset.crewMotion=cast.motion.toFixed(3);
      canvas.dataset.crewGaze=cast.crewGaze; canvas.dataset.familyGaze=cast.familyGaze;
      if(cast.crew||cast.settled){
        if(stillFor<570)idleTimer=window.setTimeout(queue,Math.max(13,574-stillFor));
        else queue();
      }else if(shadowP!==p){idleTimer=window.setTimeout(queue,95)}
      canvas.dataset.houseProgress=progress.toFixed(4);
      canvas.dataset.houseMembers=String(members.reduce((a,v)=>a+Number(v.node.visible),0));
    }
    function queue() { if (!dead && !raf) raf=requestAnimationFrame(draw); }
    signal?.throwIfAborted();
    signal?.addEventListener("abort",onAbort,{once:true});
    const resize=()=>{layoutDirty=true;queue()};
    observer = new ResizeObserver(resize); observer.observe(canvas);
    draw();
    return {
      update(value) { if (!Number.isFinite(value) || dead) return; const n=clamp(value); if (n===progress) return; progress=n; changedAt=performance.now(); clearTimeout(idleTimer); queue(); },
      setDark(value: boolean) { if (dark!==value) {dark=value;queue()} },
      resize,
      dispose,
    };
  } catch (e) { dispose(); throw e; }
}
