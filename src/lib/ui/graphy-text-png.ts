import { GRAPHY_MATERIALS, graphyFontCss, type GraphyMaterialId } from "./graphy-text-material";

/** Render a transparent texture for use as an ImageLabel when native gradients are insufficient. */
export function renderGraphyTextPng(text:string, font:string, materialId:GraphyMaterialId):HTMLCanvasElement {
  const material=GRAPHY_MATERIALS[materialId];
  const canvas=document.createElement("canvas");
  const ctx=canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível.");
  const typography=graphyFontCss(font);
  const size=160;
  const fontSpec=typography.fontStyle+" "+typography.fontWeight+" "+size+"px "+typography.fontFamily;
  ctx.font=fontSpec;
  const width=Math.ceil(ctx.measureText(text || "Texto").width);
  const scale=Math.min(1, 940/Math.max(width,1));
  canvas.width=Math.min(1024,Math.max(128,Math.ceil(width*scale)+64));
  canvas.height=Math.max(96,Math.ceil(220*scale)+40);
  const layer=document.createElement("canvas");
  layer.width=canvas.width; layer.height=canvas.height;
  const ink=layer.getContext("2d");
  if (!ink) throw new Error("Canvas indisponível.");
  const fontScaled=typography.fontStyle+" "+typography.fontWeight+" "+(size*scale)+"px "+typography.fontFamily;
  const baseline=canvas.height/2+size*scale*0.34;
  const x=canvas.width/2;
  for (const context of [ctx,ink]) {
    context.font=fontScaled;context.textAlign="center";context.textBaseline="alphabetic";
  }
  const value=text || "Texto";
  const depth=Math.max(2,Math.round(8*scale));
  ctx.lineJoin="round";
  ctx.strokeStyle=material.depth;ctx.fillStyle=material.depth;
  for(let i=depth;i>0;i--) {
    ctx.lineWidth=Math.max(1,3*scale);
    ctx.strokeText(value,x+i*.5,baseline+i);
    ctx.fillText(value,x+i*.5,baseline+i);
  }
  ctx.strokeStyle=material.edge;ctx.lineWidth=Math.max(1,3*scale);
  ctx.strokeText(value,x,baseline);
  const gradient=ink.createLinearGradient(0,baseline-size*scale,0,baseline);
  material.colors.forEach((color,i)=>gradient.addColorStop(i/(material.colors.length-1),color));
  ink.fillStyle=gradient;ink.fillText(value,x,baseline);
  ink.globalCompositeOperation="source-atop";
  let seed=27183;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  if(material.texture==="metal" || material.texture==="ice" || material.texture==="space") {
    const count=material.texture==="metal"?Math.ceil(canvas.width*1.5):Math.ceil(canvas.width*canvas.height/25);
    for(let i=0;i<count;i++) {
      const px=random()*canvas.width, py=random()*canvas.height;
      ink.fillStyle=random()>.5?"rgba(255,255,255,.22)":"rgba(20,15,30,.16)";
      ink.fillRect(px,py,material.texture==="metal"?random()*16+1:random()*3+1,1+random());
      if(material.texture==="space" && i%28===0) {
        ink.fillStyle="#ffffff";ink.fillRect(px-3,py,7,1);ink.fillRect(px,py-3,1,7);
      }
    }
  }
  if(material.texture==="fire") {
    for(let px=0;px<canvas.width;px+=Math.max(5,12*scale)) {
      const py=baseline+4, height=(12+random()*36)*scale;
      ink.beginPath();ink.moveTo(px-7,py);ink.quadraticCurveTo(px-5,py-height*.5,px+3,py-height);
      ink.quadraticCurveTo(px+1,py-height*.35,px+9,py);ink.closePath();
      ink.fillStyle=random()>.5?"#ffd44b":"#ff8c16";ink.fill();
    }
  }
  ink.globalCompositeOperation="source-over";
  if(material.texture==="fire") {
    const pixels=ink.getImageData(0,0,canvas.width,canvas.height).data;
    for(let px=12;px<canvas.width-12;px+=Math.max(8,20*scale)) {
      let py=0;
      while(py<canvas.height && pixels[(py*canvas.width+Math.floor(px))*4+3]<180) py++;
      if(py>=canvas.height) continue;
      const h=(14+random()*24)*scale;
      const flame=ctx.createLinearGradient(0,py-h,0,py+5);
      flame.addColorStop(0,"#e94d0b");flame.addColorStop(.5,"#ff9f13");flame.addColorStop(1,"#fff3a2");
      ctx.fillStyle=flame;ctx.beginPath();ctx.moveTo(px-6*scale,py+5);
      ctx.quadraticCurveTo(px-9*scale,py-h*.3,px+2*scale,py-h);
      ctx.quadraticCurveTo(px,py-h*.2,px+7*scale,py+5);ctx.closePath();ctx.fill();
    }
  }
  ctx.drawImage(layer,0,0);
  return canvas;
}

export function downloadGraphyTextPng(text:string,font:string,material:GraphyMaterialId) {
  const canvas=renderGraphyTextPng(text,font,material);
  canvas.toBlob(blob=>{
    if (!blob) return;
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");
    link.href=url;link.download="graphy-"+material+".png";link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  },"image/png");
}
