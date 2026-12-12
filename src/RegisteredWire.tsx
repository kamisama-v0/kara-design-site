import React, { useId } from "react";

/** Drawing registered to the 1440 × 960 hero photograph so both halves meet at the scan line. */
export function RegisteredWire(){
 const id=useId();
 return <svg className="registered-wire" aria-hidden="true" viewBox="0 0 1440 960" preserveAspectRatio="xMidYMid slice" fill="none">
  <defs><pattern id={id} width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" stroke="#566058" opacity=".58" strokeWidth="1"/></pattern></defs>
  <rect width="1440" height="960" fill="#1b241f"/><rect width="1440" height="960" fill={"url(#"+id+")"}/>
  <g stroke="#bac5ad" strokeWidth="1.1" opacity=".6" strokeDasharray="6 8">
   <path d="M350 122H670M350 785H1090M412 85V830M1088 106V810M345 472H738M552 845 1069 88"/>
  </g>
  <g stroke="#8fa879" strokeWidth="1.3" strokeLinejoin="round" fill="#202d23">
   <path d="M130 753 620 689 927 690 1388 814 495 920 129 777Z" fill="none" stroke="#64775f"/>
   <path d="m129 777 366 143 893-106v65L496 960H129Z" fill="none" stroke="#53654f"/>
   <path d="m411 145 82-23 50 6-48 22-1 324-37-4-1-322-37 11v621l-8-1Z"/>
   <path d="m454 148 45-16 37 5-40 15-1 322-39-1Z"/>
   <path d="m495 150 56-23 75 5v598l-80 57-10-1V481l-33-2-1 306-56-3-1-311 49 2Z"/>
   <path d="m546 143 16-10 3 151-18-48Zm37 3 42-14v594l-39 35Z" fill="#28362a"/>
   <path d="m541 445 282-283 63-16 39 22-274 298-36 6-110-5 39-14z"/>
   <path d="m504 468 113 5 8 3 27-10-24 26-124-12Z"/>
   <path d="m897 160 10-22 181 11-171 172-179 180-44-48 14-15 202-217v-26l15-27Z"/>
   <path d="m784 442 191 236 82 105-10 7-92-108-170-203Z"/>
   <path d="m759 475 170 218-10 8-179-218Z"/>
   <path d="m618 527 68-74 12 0 221 278v84l-87-8Z"/>
   <path d="m910 699 46-23 19 3v111l-34 14-13 10-15-1Z"/>
   <path d="m924 702 17-6v108l-13 10Z" fill="#33462f"/>
   <path d="m687 451 10-8v79h-10Z" fill="#18241b"/>
  </g>
  <g fill="#b8df57" fillOpacity=".22" stroke="#c3f45a" strokeLinejoin="round" strokeWidth="2.3">
   <path d="m547 586 355-382 47-42 69-19 8 1-75 93-39 16v-17l-14 5-192 196-9 14-12 3-68 73-70 71Z"/>
  </g>
  <g stroke="#c2df92" strokeWidth="2" strokeLinejoin="round">
   <path d="m412 781-.2-636 84-23m-41 351V148l42-14m-.8 339V151l56-24 74 5-44 14-.2 248"/>
   <path d="m503 468 112 6m-71-28 279-284 103 6m-385 316v303m156-334 216 276m12-26v110"/>
  </g>
  <g stroke="#c5e77c" strokeWidth="1.2" opacity=".8"><path d="m363 121 6 0m-3-3v6m-3 656 6 0m-3-3v6m721-635h7m-3.5-3.5v7"/></g>
 </svg>;
}