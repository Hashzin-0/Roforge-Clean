export type BannerParticle = {
 x:number;y:number;startX:number;startY:number;delay:number;size:number;color:string;phase:number;
};

export function bannerHash(n:number) {
 const value=Math.sin(n*127.1+311.7)*43758.5453123;
 return value-Math.floor(value);
}

export function coverRect(iw:number,ih:number,w:number,h:number) {
 const scale=Math.max(w/iw,h/ih);
 const width=iw*scale,height=ih*scale;
 return {x:(w-width)/2,y:(h-height)/2,width,height};
}

export function smoothBannerProgress(value:number) {
 const t=Math.max(0,Math.min(1,value));
 return t*t*(3-2*t);
}

// Sample the decoded image in its displayed, cover-cropped coordinates.
export function makeBannerParticles(data:Uint8ClampedArray,cols:number,rows:number,w:number,h:number):BannerParticle[] {
 const particles:BannerParticle[]=[];
 const cw=w/cols,ch=h/rows;
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const i=y*cols+x,p=i*4;
  if(data[p+3]<12)continue;
  const random=bannerHash(i+1),px=(x+.5)*cw,py=(y+.5)*ch;
  particles.push({
   x:px,y:py,startX:px-(.12+random*.28)*w,
   startY:py+(bannerHash(i+103)-.5)*h*.85,
   delay:Math.min(.68,(x/Math.max(1,cols-1))*.46+random*.18),
   size:Math.max(cw,ch)*(.72+random*.35),
   color:'rgba('+data[p]+','+data[p+1]+','+data[p+2]+','+(data[p+3]/255)+')',
   phase:bannerHash(i+31)*Math.PI*2
  });
 }
 return particles;
}

export function bannerParticleAt(p:BannerParticle,progress:number) {
 const t=smoothBannerProgress((progress-p.delay)/.32);
 const drift=(1-t)*Math.sin(p.phase+t*5)*12;
 return {x:p.startX+(p.x-p.startX)*t,y:p.startY+(p.y-p.startY)*t+drift,
  alpha:Math.min(1,t*3)*(.45+.55*t),size:p.size*(.5+.5*t)};
}
