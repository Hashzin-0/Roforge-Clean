import {outlines} from "./footer-outlines";

let cursor=4;
export const glyphMetrics=outlines.map(g=>{const x=cursor+g.width/2;cursor+=g.width+7;return {...g,x};});
export const width=cursor-3, height=235, baseline=113;
export const quietPath=(w:number)=>`M${-w/2} 66H${w/2}V80H${-w/2}Z`;
