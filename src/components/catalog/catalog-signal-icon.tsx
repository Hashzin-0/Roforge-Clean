import {Download,Flame,MessageSquare,Star,Triangle,Users} from "lucide-react";

const icons={downloads:Download,usage:Users,comments:MessageSquare,up:Triangle,down:Triangle,hype:Flame,favorite:Star};
type Signal=keyof typeof icons;

// Animated foregrounds are independent of the real glyph and never change
// the dimensions of the indicator rail.
const energy:Record<Signal,string>={
 downloads:"M12 1v13m-4-4 4 4 4-4M3 16v4h18v-4m-20 1h1m20 0h1",
 usage:"M3 6q3-5 6-2m6 0q3-3 6 2M1 14l3-2 3 3 3-5 3 5 3-3 3 2 4-2",
 comments:"M2 6h20v10H8l-5 4v-4H2zM6 10h2m3 0h2m3 0h2",
 up:"M4 18l8-14 8 14zM3 11l2-3m14 0 2 3M8 21h8",
 down:"M4 6l8 14 8-14zM3 13l2 3m14 0 2-3M8 3h8",
 hype:"M5 19q-4-6 3-12l1 5q5-6 3-11 9 8 8 13-1 8-9 8m-5-1-2 2M21 3l1-2M3 5 1 3",
 favorite:"M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1zM1 2l2 2m18 0 2-2m-1 21-2-2M2 23l2-2"
};
const sparks:Record<Signal,string>={
 downloads:"M2 17h4m12 0h4M12 20v3",
 usage:"M1 5h3m16 0h3M12 17v4",
 comments:"M6 12h1m4 0h2m4 0h1",
 up:"M3 2l2 2m14 0 2-2M12 0v3",
 down:"M3 22l2-2m14 0 2 2m-9 2v-3",
 hype:"M0 8l3 1m17-5 2-4M23 10l-2 1",
 favorite:"M12 0v3M0 12h3m18 0h3m-12 9v3"
};
export function CatalogSignalIcon({signal,filled=false,size=14}:{signal:Signal;filled?:boolean;size?:number}){
 const Glyph=icons[signal];
 return <span className="rf-signal-glyph" data-glyph={signal} aria-hidden="true">
  <Glyph className={"rf-signal-original"+(signal==="down"?" rf-down":"")} size={size} fill={filled?"currentColor":"none"}/>
  <svg className="rf-signal-energy" viewBox="0 0 24 24" width={size} height={size} fill="none" focusable="false">
   <path className="rf-signal-trail" d={energy[signal]} pathLength="1"/>
   <path className="rf-signal-sparks" d={sparks[signal]}/>
  </svg>
 </span>;
}
