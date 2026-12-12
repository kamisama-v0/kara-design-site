import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function makeGroundUpPeople(){
  const group = new Group();
  group.name = "Brick figures";
  const block=new RoundedBoxGeometry(1,1,1,2,.105), plain=new BoxGeometry(1,1,1);
  const cylinder=new CylinderGeometry(.5,.5,1,18), round=new SphereGeometry(.5,14,10);
  const cap=new SphereGeometry(.5,20,10,0,Math.PI*2,0,Math.PI/2);
  const claw=new TorusGeometry(.38,.14,6,14,Math.PI*1.66);
  const material=(color:number)=>new MeshStandardMaterial({color,roughness:.44});
  const gold=material(0xffc837), line=material(0x27241d), helmet=material(0xf4a933);
  const iron=material(0x545d60), ash=material(0xb48a5c), stripe=material(0xf5dc83);
  function piece(parent:Group,geo:typeof plain | typeof cylinder | typeof round | typeof claw,mat:MeshStandardMaterial,
    x:number,y:number,z:number,w:number,h:number,d:number, shadow=true){
    const m=new Mesh(geo,mat);
    m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=shadow;m.receiveShadow=true;
    parent.add(m);return m;
  }
  const rect=(p:Group,m:MeshStandardMaterial,x:number,y:number,z:number,w:number,h:number,d:number)=>piece(p,block,m,x,y,z,w,h,d);
  function figure(name:string,top:number,legs:number,hair:number,kind:"crew"|"short"|"bob"|"child"){
    const p=new Group();p.name=name;group.add(p);
    const shirt=material(top), denim=material(legs), coiffure=material(hair);
    rect(p,denim,0,.46,0,.45,.14,.24);
    for(const x of [-.12,.12]){
      rect(p,denim,x,.23,.005,.205,.43,.237);
      rect(p,denim,x,.077,.06,.205,.145,.34);
    }
    rect(p,shirt,0,.69,0,.48,.4,.265);
    piece(p,cylinder,gold,0,.914,0,.24,.095,.24);
    const headStart=p.children.length;
    piece(p,cylinder,gold,0,1.087,0,.335,.305,.335);
    piece(p,cylinder,gold,0,1.252,0,.171,.063,.171);
    for(const x of [-.063,.063])piece(p,round,line,x,1.109,.159,.041,.05,.027,false);
    piece(p,claw,line,0,1.049,.172,.107,.085,.024,false).rotation.z=1.56;
    if(kind==="crew"){
      piece(p,cylinder,helmet,0,1.209,.045,.433,.06,.456);
      piece(p,cap,helmet,0,1.219,0,.415,.29,.403);
      rect(p,helmet,0,1.348,-.01,.105,.041,.23);
      for(const x of [-.13,.13])rect(p,stripe,x,.70,.139,.038,.31,.012).castShadow=false;
      rect(p,stripe,0,.557,.142,.413,.046,.017).castShadow=false;
    }else {
      piece(p,cap,coiffure,0,1.196,-.015,.374,.23,.364);
      rect(p,coiffure,0,kind==="bob"?1.026:1.125,-.126,.328,kind==="bob"?.33:.14,.134);
      if(kind==="bob")for(const x of [-.154,.154]) rect(p,coiffure,x,1.085,-.033,.092,.26,.246);
      else rect(p,coiffure,-.068,1.19,.117,.196,.092,.157).rotation.z=.21;
    }
    const head=new Group(); head.position.y=.93;
    for(const m of p.children.slice(headStart)){if(m.position.y<.93)continue;head.add(m);m.position.y-=.93} p.add(head);
    function arm(sign:number){
      const pivot=new Group();p.add(pivot);pivot.position.set(sign*.249,.831,0);pivot.rotation.z=sign*.17;
      piece(p,round,shirt,sign*.025,-.045,0,.174,.161,.177);
      rect(pivot,shirt,sign*.014,-.136,0,.159,.254,.177);
      piece(pivot,claw,gold,sign*.026,-.293,.037,.16,.155,.15).rotation.z=-1.05;
      return pivot;
    }
    return {p,head,left:arm(-1),right:arm(1)};
  }
  const a=figure("Crew / carpenter",0xc85b2e,0x384b58,0,"crew");
  const b=figure("Crew / surveyor",0xd08939,0x333f48,0,"crew");
  const father=figure("Family / father",0x49747f,0x35424d,0x322519,"short");
  const mother=figure("Family / mother",0x9c493a,0x54403a,0x442d22,"bob");
  const son=figure("Family / son",0x62834b,0x4a565d,0x523725,"child");
  son.p.scale.setScalar(.73);
  const crew=[a,b], family=[father,mother,son];
  const timber=new Group(); group.add(timber); timber.name="Timber and toolbox";
  for(let i=0;i<3;i++)rect(timber,ash,0,.06+i*.09,i%2*.05,1.08,.088,.16);
  rect(timber,iron,.68,.12,.17,.29,.23,.26);
  rect(timber,iron,.68,.25,.17,.13,.086,.06);
  const tool=rect(a.right,iron,.025,-.28,.08,.05,.26,.06);tool.rotation.x=Math.PI/2;
  const toolHead=rect(a.right,iron,.025,-.26,.208,.17,.063,.055);
  const plan=new Group(); b.p.add(plan); plan.name="Open blueprint";
  const blue=material(0x245391), paper=material(0xe8f4ff);
  rect(plan,blue,0,0,0,.73,.47,.035);
  for(const [x,y,w,h] of [[0,.156,.54,.017],[0,-.135,.54,.017],[-.26,.01,.017,.3],[.26,.01,.017,.3],[.024,.055,.013,.20],[-.105,-.018,.31,.012],[.165,.055,.18,.012]])
    rect(plan,paper,x,y,.022,w,h,.008).castShadow=false;
  const smooth=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t)};
  // Separate palettes so the dissolve doesn't make matching parts on the
  // other cast transparent. Opaque poses keep their regular depth writes.
  function fadeSet(roots:Group[]){
    const clones=new Map<MeshStandardMaterial,MeshStandardMaterial>();
    const parts: Array<{mesh:Mesh;shadow:boolean}>=[];
    roots.forEach(root=>root.traverse(node=>{
      if(!(node instanceof Mesh)||!(node.material instanceof MeshStandardMaterial))return;
      const source=node.material as MeshStandardMaterial;
      let mat=clones.get(source);
      if(!mat){mat=source.clone();clones.set(source,mat)}
      node.material=mat;parts.push({mesh:node,shadow:node.castShadow});
    }));
    let last=-1;
    return (opacity:number)=>{
      if(opacity===last)return;last=opacity;
      for(const mat of clones.values()){
        const translucent=opacity>0&&opacity<.999;
        if(mat.transparent!==translucent){mat.transparent=translucent;mat.needsUpdate=true}
        mat.opacity=opacity;
      }
      for(const {mesh,shadow} of parts)mesh.castShadow=shadow&&opacity>.77;
    };
  }
  const fadeCrew=fadeSet([a.p,b.p,timber]),fadeFamily=fadeSet(family.map(x=>x.p));
  const angle=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  const limited=(n:number,limit:number)=>Math.max(-limit,Math.min(limit,n));
  function turn(fig:ReturnType<typeof figure>,camera:{x:number;z:number},x:number,z:number,blend:number,look:number){
    const houseYaw=Math.atan2(x-fig.p.position.x,z-fig.p.position.z);
    const base=fig.p.rotation.y+angle(fig.p.rotation.y,houseYaw)*blend;
    const cameraYaw=Math.atan2(camera.x-fig.p.position.x,camera.z-fig.p.position.z);
    const towardViewer=angle(base,cameraYaw);
    // Feet stay planted. The torso leads, then the head looks over the shoulder.
    const torso=limited(towardViewer*.43,1.02);
    fig.p.rotation.y=base+torso*look;
    fig.head.rotation.y+=limited(towardViewer-torso,1.31)*look;
    return Math.cos(angle(fig.p.rotation.y+fig.head.rotation.y,cameraYaw));
  }
  const glance=(t:number,from:number,hold:number)=>smooth((t-from)/.47)*(1-smooth((t-from-hold)/.55));
  return {group,update(p:number,idle=0,camera={x:13,z:15}){
    const working=p>=.125 && p<.838, arriving=smooth((p-.869)/.121);
    fadeCrew(smooth((p-.125)/.025)*(1-smooth((p-.800)/.038)));
    fadeFamily(smooth((p-.869)/.035));
    const planning=working&&p<.229, cycle=idle%5.1;
    const shy=smooth((cycle-.28)/.56)*(1-smooth((cycle-2.12)/.53));
    const rub=Math.sin(cycle*15)*shy;
    plan.visible=planning; tool.visible=toolHead.visible=working&&!planning&&shy<.32;
    for(const x of crew)x.p.visible=working;
    for(const x of family)x.p.visible=arriving>0;
    timber.visible=working;
    timber.position.set(-2.2,.003,3.40);
    timber.rotation.y=.31;
    const spread=smooth((p-.229)/.06);
    a.p.position.set(-1.62+.28*spread,.004,3.02-.19*spread);
    b.p.position.set(-.69+3.61*spread,.003,3.08+.04*spread);
    a.p.rotation.y=.74-1.02*spread+(.06+.52*spread)*shy;
    b.p.rotation.y=.44-1.13*spread;
    a.head.rotation.set((planning?.12:0)+.34*shy,-.21*shy,.23*shy);
    b.head.rotation.x=planning?.57+.065*Math.sin(idle*2.8):.10*Math.sin(idle*2);
    b.head.rotation.y=planning?-.12*Math.sin(idle*1.8):0;
    a.left.rotation.x=planning?-.81-.10*Math.sin(idle*3):-.33;
    a.right.rotation.x=(planning?-.95:-.69+Math.sin(p*72)*.53)*(1-shy)+(-2.73+.11*rub)*shy;
    a.right.rotation.z=.17-.55*shy;
    b.left.rotation.x=planning?-1.01:-1.02+.14*Math.sin(p*48+idle*2);
    b.right.rotation.x=planning?-1.03:-.58+.22*Math.sin(p*37+idle*2);
    plan.position.set(0,.662+.014*Math.sin(idle*2.8),.285);
    // Tilt the printed side up and back toward the readers, not out at the viewer.
    plan.rotation.set(-1.99+.026*Math.sin(idle*2.5),-.085,0);
    father.p.position.set(-.96,.005,3.19+.90*(1-arriving));
    mother.p.position.set(-.15,.006,3.01+.83*(1-arriving));
    son.p.position.set(.71,.011,3.50+.66*(1-arriving));
    father.p.rotation.y=.33;mother.p.rotation.y=.61;son.p.rotation.y=.21;
    const stride=Math.sin(arriving*Math.PI*5)*(1-arriving);
    father.left.rotation.x=-.18+stride*.36;father.right.rotation.x=-.07-stride*.36;
    mother.left.rotation.x=-.32-stride*.29;mother.right.rotation.x=.12+stride*.29;
    // Focus on the work or front door by default. Only one glance leads each beat.
    const beat=idle%6.6;
    const aLook=glance(beat,2.05,1.00)*spread, bLook=glance(beat,.95,1.19)*spread;
    const aFace=turn(a,camera,.65,1.72,spread,aLook);
    const bFace=turn(b,camera,1.65,1.88,spread,bLook);

    const settled=arriving>.997;
    const dadLook=settled?glance(beat,2.25,1.0):0;
    const momLook=settled?glance(beat,1.48,1.24):0;
    const sonLook=settled?glance(beat,.95,1.64):0;
    father.head.rotation.y=mother.head.rotation.y=son.head.rotation.y=0;
    const dadFace=turn(father,camera,1.46,1.91,1,dadLook);
    const momFace=turn(mother,camera,1.55,1.90,1,momLook);
    const sonFace=turn(son,camera,1.56,2.05,1,sonLook);
    son.right.rotation.x=-.15-sonLook*(.93+.16*Math.sin(idle*12));
    son.right.rotation.z=.24+sonLook*.23;
    return {crew:working?2:0,family:arriving>0?3:0,pose:working?(planning?"planning":shy>.34?"shy":"working"):"none",motion:working?idle:0,
      crewGaze:working&&!planning&&(aLook>.55&&aFace>.25||bLook>.55&&bFace>.25)?"viewer":"house",
      familyGaze:settled&&(dadLook>.55&&dadFace>.25||momLook>.55&&momFace>.25||sonLook>.55&&sonFace>.25)?"viewer":"house", settled};
  }};
}