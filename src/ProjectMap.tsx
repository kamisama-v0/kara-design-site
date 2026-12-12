import React, {useState} from "react";
import "./project-map.css";

const projects=[
 {id:"ui",n:"01",name:"Kara UI",kind:"Component registry",body:"React components for product interfaces. Try the examples, then install the source with the shadcn CLI.",link:"https://karaui.kamisama-v0.my.id/",action:"Explore Kara UI",anchor:[205,66,233,151],tone:"interface"},
 {id:"ulin",n:"02",name:"Norzein Akbar",kind:"Business website",body:"A site for an ulin timber yard in Kerobokan, Bali, with a bilingual journal and directions to the yard.",link:"https://norzein-akbar.netlify.app/",action:"Visit the website",anchor:[443,25,487,119],tone:"timber"},
 {id:"kls",n:"03",name:"KLS Bali",kind:"Archived website",body:"The earlier KLS site preserved as a design archive, with screenshots of the original pages.",link:"/#kls-title",action:"Find the archive",anchor:[653,80,615,166],tone:"stone"},
 {id:"ground",n:"04",name:"From Ground Up",kind:"Interactive field study",body:"Build a tropical pavilion as you scroll, from the first footing to the last light.",link:"/from-ground-up/",action:"Open the 3D study",anchor:[774,151,794,217],tone:"garden"}
] as const;
const views=[{label:"All projects",ids:["ui","ulin","kls","ground"]},{label:"Client work",ids:["ulin","kls"]},{label:"Kara lab",ids:["ui","ground"]}] as const;
type Project=typeof projects[number]["id"];
type Point=[number,number,number];
type Face="top"|"east"|"west"|"accent"|"accent2"|"glass"|"green"|"timber"|"paper"|"shadow"|"road";
const iso=([x,y,z]:Point):[number,number]=>[.91*(x-y),.455*(x+y)-z];
const points=(p:Point[])=>p.map(pt=>iso(pt).map(n=>Math.round(n*10)/10).join(",")).join(" ");
function Facet({pts,face}: {pts:Point[];face:Face}) {
 return <polygon className={"km-face km-"+face} points={points(pts)}/>;
}
function Prism({x=0,y=0,z=0,w,d,h,cap="top",front="east",side="west"}:
 {x?:number;y?:number;z?:number;w:number;d:number;h:number;cap?:Face;front?:Face;side?:Face}) {
 const X=x+w,Y=y+d,Z=z+h;
 return <>
  <Facet face={side} pts={[[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]]}/>
  <Facet face={front} pts={[[X,y,z],[X,Y,z],[X,Y,Z],[X,y,Z]]}/>
  <Facet face={cap} pts={[[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]]}/>
 </>;
}
function Floor({x,y,w,d,face="road",z=1}:{x:number;y:number;w:number;d:number;z?:number;face?:Face}) {
 return <Facet face={face} pts={[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]]}/>;
}
function Strip({x,y,w,z=0,t=13}:{x:number;y:number;w:number;z?:number;t?:number}){
 return <Facet face="glass" pts={[[x,y,z],[x+w,y,z],[x+w,y,z+t],[x,y,z+t]]}/>;
}
function SideStrip({x,y,d,z=0,t=13}:{x:number;y:number;d:number;z?:number;t?:number}){
 return <Facet face="glass" pts={[[x,y,z],[x,y+d,z],[x,y+d,z+t],[x,y,z+t]]}/>;
}
function Roof({x,y,z,w,d,r,cap="accent"}:{x:number;y:number;z:number;w:number;d:number;r:number;cap?:Face}) {
 const X=x+w,Y=y+d,M=y+d/2;
 return <>
  <Facet face="west" pts={[[X,y,z],[X,Y,z],[X,M,z+r]]}/>
  <Facet face={cap} pts={[[x,y,z],[X,y,z],[X,M,z+r],[x,M,z+r]]}/>
  <Facet face="accent2" pts={[[x,M,z+r],[X,M,z+r],[X,Y,z],[x,Y,z]]}/>
 </>;
}
function Tree({x,y,s=1}:{x:number;y:number;s?:number}) {
 const [a,b]=iso([x,y,0]);
 return <g transform={`translate(${a} ${b}) scale(${s})`}>
  <path className="km-tree-stem" d="M0 0v-32" fill="none"/>
  <path className="km-face km-green" d="M0-48 13-26 9-17 0-12-10-18-13-26Z"/>
  <path className="km-tree-stem" d="m0-13 0-25m0 13 6-5m-6 9-6-7" fill="none"/>
 </g>;
}
function Platform({w,d}:{w:number;d:number}) {
 return <g className="km-island">
   <g transform="translate(9 11)"><Floor x={0} y={0} w={w} d={d} face="shadow" z={-9}/></g>
   <Prism w={w} d={d} z={-10} h={10} cap="paper"/>
 </g>;
}
function StudioBlock() {
 return <g transform="translate(183 137)">
  <Platform w={214} d={124}/>
  <Floor x={15} y={87} w={185} d={22}/>
  <Prism x={44} y={27} w={102} d={58} h={45} cap="accent2"/>
  <Prism x={43} y={26} z={44} w={104} d={60} h={5} cap="accent"/>
  <Strip x={53} y={85} w={82} z={10} t={21}/>
  {[59,73,87,101,115,129].map(x=><Prism key={x} x={x} y={85} w={1.5} d={2} h={43}/>)}
  <SideStrip x={146} y={34} d={45} z={13} t={17}/>
  <Prism x={58} y={40} z={49} w={37} d={29} h={8} cap="top"/>
  <Prism x={103} y={40} z={49} w={27} d={29} h={8} cap="top"/>
  <Prism x={162} y={24} w={32} d={38} h={29} cap="accent"/>
  <Strip x={166} y={62} w={23} z={11} t={10}/>
  <Prism x={151} y={91} w={16} d={9} h={4}/><Prism x={177} y={91} w={16} d={9} h={4}/>
  <Tree x={24} y={91} s={.88}/><Tree x={191} y={79} s={.77}/>
 </g>;
}
function TimberBlock(){
 return <g transform="translate(466 84)">
  <Platform w={211} d={153}/>
  <Floor x={14} y={109} w={184} d={32}/>
  <Prism x={24} y={24} w={91} d={65} h={31} cap="top" front="timber"/>
  <Roof x={20} y={20} z={31} w={100} d={74} r={20} cap="top"/>
  <Facet face="timber" pts={[[34,89,0],[101,89,0],[101,89,25],[34,89,25]]}/>
  {[38,60,82,102].map(x=><Prism key={x} x={x} y={89} w={3} d={2} h={30}/>)}
  {[26,41,56].map((x,i)=><Prism key={x} x={x} y={100+i*3} w={30} d={10} h={7+i*2} cap="timber" front="timber"/>)}
  <Prism x={126} y={36} w={61} d={64} h={49} cap="top"/>
  <Prism x={124} y={34} z={49} w={65} d={68} h={4} cap="glass"/>
  <SideStrip x={187} y={42} d={54} z={16} t={18}/>
  <Strip x={132} y={100} w={49} z={18} t={16}/>
  {[139,152,170].map(x=><Prism key={x} x={x} y={100} w={2} d={2} h={43}/>)}
  <Prism x={137} y={46} z={53} w={26} d={23} h={4} cap="top"/>
  <Tree x={183} y={124} s={.9}/><Tree x={157} y={132} s={.6}/>
 </g>;
}
function FieldBlock(){
 return <g transform="translate(744 176)">
  <Platform w={224} d={150}/>
  <Floor x={14} y={15} w={196} d={119} face="green" z={1}/>
  <Floor x={45} y={94} w={145} d={19}/>
  <Floor x={164} y={111} w={25} d={38}/>
  <Prism x={58} y={33} w={114} d={62} h={5} cap="paper"/>
  <Prism x={74} y={41} z={5} w={86} d={45} h={24} front="glass" side="timber"/>
  <Strip x={81} y={86} w={57} z={8} t={18}/>
  {[63,88,113,138,164].map(x=><Prism key={x} x={x} y={87} z={5} w={3} d={3} h={23} front="timber"/>)}
  <Roof x={55} y={30} z={29} w={121} d={66} r={23} cap="timber"/>
  <Tree x={190} y={69}/><Tree x={27} y={105} s={1.16}/><Tree x={51} y={128} s={.65}/>
  <Floor x={185} y={24} w={11} d={35} face="glass"/>
 </g>;
}
function MapDrawing({selected,pick,visible}:{selected:Project;pick:(id:Project)=>void;visible:readonly Project[]}) {
 return <svg viewBox="0 0 1040 412" className="km-svg" aria-hidden="true" focusable="false">
  <g className="km-survey" fill="none">
   <path d="M57 68h18m-9-9v18M962 51h18m-9-9v18M73 337h18m-9-9v18M959 378h18m-9-9v18"/>
   <path className="km-route" d="M238 303 363 366 605 245 686 286m-76-1-84 42 72 36m-236-199-22-11-69 35"/>
   <circle cx="363" cy="366" r="4"/><circle cx="605" cy="245" r="4"/><circle cx="526" cy="327" r="4"/>
   <path d="m84 195 16 8m-11 0 16 8m285 18 13 7m-6 0 13 7m-13 83 13 7m-6 0 13 7m424 36 13 7m-6 0 13 7M793 78l15 8m-7 0 15 8"/>
   <path d="M947 95v-35m-7 11 7-11 7 11m-18 24h22"/><text x="947" y="53" textAnchor="middle">N</text>
  </g>
  <text className="km-map-type" x="122" y="281" transform="rotate(26 122 281)">INTERFACE LAB</text>
  <text className="km-map-type" x="359" y="221" transform="rotate(26 359 221)">CLIENT WORK</text>
  <text className="km-map-type" x="635" y="317" transform="rotate(26 635 317)">FIELD STUDIES</text>
  <StudioBlock/><TimberBlock/><FieldBlock/>
  {projects.map(({id,n,name,anchor:[x,y,tx,ty]})=>{
   const w=id==="ground"?154:id==="ulin"?143:105;
   return <g key={id} data-pin={id} data-active={selected===id} data-muted={!visible.includes(id)} className="km-pin" onClick={()=>visible.includes(id)&&pick(id)}>
    <path d={`M${x+18} ${y+29} ${x+18} ${y+38} ${tx} ${ty}`}/>
    <circle cx={tx} cy={ty} r="4"/>
    <rect x={x} y={y} width={w} height="29" rx="3"/>
    <text x={x+10} y={y+18} className="km-pin-index">{n}</text>
    <text x={x+30} y={y+18}>{name}</text>
   </g>;
  })}
 </svg>;
}
export function ProjectMap(){
 const [view,setView]=useState(0);
 const [selected,select]=useState<Project>("ui");
 const visible=views[view].ids as readonly Project[];
 const project=projects.find(p=>p.id===selected)!;
 return <section className="frame km-section" id="project-map" aria-labelledby="km-title">
   <div className="section-rule"><span className="eyebrow">01 / Portfolio atlas</span><span className="eyebrow quiet">Kara Design</span></div>
   <div className="section-title km-title"><h1 id="km-title">The work, <em>mapped.</em></h1><p>Four stops across the studio: a component library, client websites, and a pavilion you can build with a scroll.</p></div>
   <div className="km-board">
    <div className="km-toolbar">
     <div className="km-views" role="group" aria-label="Filter projects">
      {views.map(({label,ids},i)=><button key={label} type="button" aria-pressed={view===i} onClick={()=>{setView(i);if (!(ids as readonly Project[]).includes(selected))select(ids[0]);}}>{label}</button>)}
     </div>
     <span className="km-caption" aria-hidden="true">AXONOMETRIC INDEX / 01</span>
    </div>
    <MapDrawing selected={selected} pick={select} visible={visible}/>
    <div className="km-index" role="group" aria-label="Select a project">
     {projects.filter(p=>visible.includes(p.id)).map(p=><button key={p.id} type="button" aria-pressed={p.id===selected} onClick={()=>select(p.id)}><span>{p.n}</span> {p.name}</button>)}
    </div>
    <div className="km-detail">
     <div className="km-detail-label"><span>{project.n} / 04</span><span>{project.kind}</span></div>
     <div aria-live="polite" aria-atomic="true"><h2>{project.name}</h2><p>{project.body}</p></div>
     <a href={project.link} className="km-action"><span>{project.action}</span><span aria-hidden="true">&#8599;</span></a>
    </div>
   </div>
 </section>;
}
