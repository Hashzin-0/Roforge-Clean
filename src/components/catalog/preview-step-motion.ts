type Cue={selector:string;frames:Keyframe[];duration:number;delay:number;stagger?:number};

const apertureClosed="polygon(0 47%,100% 47%,100% 53%,0 53%)";
const apertureOpen="polygon(0 0,100% 0,100% 100%,0 100%)";
const dissolve="inset(0 100% 0 0)";
const show="inset(0 0 0 0)";
const easing="cubic-bezier(.18,.86,.24,1)";
const outgoing:Cue[]=[
 {selector:"[data-preview-art]",frames:[{clipPath:apertureOpen,opacity:1},{clipPath:apertureClosed,transform:"perspective(1000px) translateZ(-60px) rotateY(13deg)",opacity:.4}],duration:220,delay:0},
 {selector:"[data-preview-kind]",frames:[{opacity:1},{transform:"translateX(14px) skewX(10deg)",opacity:0}],duration:135,delay:0},
 {selector:"[data-preview-word]",frames:[{opacity:1,clipPath:show},{clipPath:"inset(0 0 97% 0)",transform:"translateY(-14px) skewY(-7deg)",opacity:0}],duration:145,delay:8,stagger:8},
 {selector:"[data-preview-description]",frames:[{opacity:1,clipPath:show},{clipPath:"inset(100% 0 0 0)",opacity:0}],duration:160,delay:26},
 {selector:".rf-preview-tile",frames:[{opacity:1},{transform:"perspective(420px) rotateX(54deg) translateY(12px)",opacity:0}],duration:120,delay:6,stagger:14},
 {selector:"[data-preview-projector]",frames:[{opacity:0,transform:"translateY(-110%) skewX(-15deg)"},{opacity:.55,offset:.4},{opacity:0,transform:"translateY(110%) skewX(-15deg)"}],duration:220,delay:0}
];
const incoming:Cue[]=[
 {selector:"[data-preview-art]",frames:[
  {clipPath:apertureClosed,opacity:.55,transform:"perspective(1000px) translateZ(-105px) rotateY(-16deg)",filter:"saturate(.35) brightness(1.4)"},
  {clipPath:apertureOpen,opacity:1,transform:"perspective(1000px) translateZ(4px) rotateY(2deg)",filter:"saturate(1.25) brightness(1.07)",offset:.66},
  {clipPath:apertureOpen,opacity:1,transform:"none",filter:"none"}],duration:470,delay:0},
 {selector:"[data-preview-kind]",frames:[{clipPath:dissolve,opacity:.35,transform:"translateX(-20px) skewX(-14deg)"},{clipPath:show,opacity:1,transform:"none"}],duration:225,delay:72},
 {selector:"[data-preview-word]",frames:[
  {clipPath:"inset(0 0 100% 0)",opacity:0,transform:"perspective(400px) rotateX(-45deg) translateY(14px)"},
  {clipPath:show,opacity:1,transform:"perspective(400px) rotateX(5deg) translateY(-2px)",textShadow:"0 2px 13px #ffae68",offset:.61},
  {clipPath:show,opacity:1,transform:"none",textShadow:"none"}],duration:370,delay:110,stagger:22},
 {selector:"[data-preview-description]",frames:[{clipPath:"inset(100% 0 0 0)",opacity:.12,transform:"translateY(10px)"},{clipPath:show,opacity:1,transform:"none"}],duration:315,delay:176},
 {selector:".rf-preview-tile",frames:[
  {clipPath:"inset(0 0 95% 0)",opacity:0,transform:"perspective(480px) rotateX(-50deg) translateZ(-20px) translateY(12px)"},
  {clipPath:show,opacity:1,transform:"perspective(480px) rotateX(8deg) translateY(-2px)",offset:.65},
  {clipPath:show,opacity:1,transform:"none"}],duration:330,delay:195,stagger:35},
 {selector:".rf-preview-tile>svg:first-child",frames:[{opacity:0,transform:"translateX(-9px)",filter:"brightness(2)"},{opacity:1,transform:"none",filter:"none"}],duration:220,delay:288,stagger:34},
 {selector:"[data-preview-projector]",frames:[{opacity:0,transform:"translateX(-130%) skewX(-17deg)"},{opacity:.7,offset:.32},{opacity:0,transform:"translateX(130%) skewX(-17deg)"}],duration:450,delay:36}
];

/** Only the pieces move. The modal, its backdrop and the close hit target never flip. */
export function previewStepMotion(root:HTMLElement,phase:"exit"|"enter"){
 const cues=phase==="exit"?outgoing:incoming;
 const animations=cues.flatMap(cue=>Array.from(root.querySelectorAll<HTMLElement|SVGElement>(cue.selector)).map((node,i)=>
  node.animate(cue.frames,{duration:cue.duration,delay:cue.delay+Math.min(i,8)*(cue.stagger??0),easing,fill:"both"})
 ));
 return {
  finished:Promise.allSettled(animations.map(animation=>animation.finished)),
  cancel:()=>animations.forEach(animation=>animation.cancel())
 };
}
