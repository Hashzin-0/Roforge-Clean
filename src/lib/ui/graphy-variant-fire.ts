import type { FireRaster } from "./graphy-fire-renderer";
import { clamp, smooth, shapeNoise, shapeHash, variantRaster, type VariantSlot, type VariantPixel } from "./graphy-variant-kernel";

type RGB = [number, number, number];
type Palette = [RGB, RGB, RGB, RGB, RGB];
type Family = {
  sway: number;
  stretch: number;
  ink: number;
  cooling: number;
  crust: number;
  palette: Palette;
};

const WARM:Palette = [[85,4,1],[213,24,2],[255,93,4],[255,208,49],[255,252,226]];
const FAMILIES:Readonly<Record<string,Family>> = {
  fire: {sway:1,stretch:1,ink:0,cooling:.15,crust:0,palette:WARM},
  fireIllustrated: {sway:.88,stretch:.82,ink:1,cooling:0,crust:0,palette:[[83,9,3],[178,18,4],[255,72,3],[255,187,12],[255,239,133]]},
  fireNeon: {sway:1.12,stretch:.84,ink:.32,cooling:.10,crust:0,palette:[[106,8,45],[246,12,69],[255,77,14],[255,197,41],[255,255,205]]},
  fireTorch: {sway:.74,stretch:1.15,ink:0,cooling:.08,crust:0,palette:[[49,26,110],[231,64,9],[255,137,15],[255,222,59],[255,253,239]]},
  fireBlue: {sway:1.08,stretch:1,ink:0,cooling:.12,crust:0,palette:[[5,12,78],[12,45,212],[22,159,255],[89,226,255],[235,255,255]]},
  fireEmbers: {sway:.67,stretch:.68,ink:0,cooling:.21,crust:.63,palette:[[24,10,8],[119,28,7],[235,73,10],[255,166,32],[255,235,149]]},
  fireLava: {sway:.70,stretch:.70,ink:0,cooling:.12,crust:.77,palette:[[33,16,15],[148,26,6],[248,64,2],[255,154,8],[255,232,87]]},
  volcano: {sway:.76,stretch:.84,ink:0,cooling:.22,crust:.94,palette:[[28,20,22],[86,22,19],[225,53,8],[255,143,12],[255,225,94]]},
};

const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const paletteColor=(p:Palette,t:number):RGB=>{
  const v=clamp(t)*4, i=Math.min(3,Math.floor(v)), f=smooth(v-i);
  return [mix(p[i][0],p[i+1][0],f),mix(p[i][1],p[i+1][1],f),mix(p[i][2],p[i+1][2],f)];
};

/**
 * Fire variants are inverse-flow fields on the complete source silhouette,
 * not repeated flame sprites or independent texture overlays. The same
 * deformed coordinate transports colour, opacity and the distance field,
 * including the counters of each glyph. Buoyant gas and coherent vortices
 * are approximated as art-directed 2D fields rather than a full simulation.
 * References: Stanford fire-sg02; Bridson et al. Curl-Noise (SIGGRAPH 2007).
 */
export function renderFireVariant(base:FireRaster,id:string,slot:VariantSlot,size:number):FireRaster {
  const family=FAMILIES[id]??FAMILIES.fire;
  const phase=shapeHash(Object.keys(FAMILIES).indexOf(id)+12,slot+154)*Math.PI*2;
  const scale=Math.max(1,size);
  const cooling=family.cooling;
  return variantRaster(base,scale,{
    warp(x,y,u,v) {
      const height=(base.baseline-y)/scale;
      const air=smooth((height-.48)/.78);
      const rooted=smooth((height+.12)/.67);
      const bulk=.24+.76*rooted;
      const drift=shapeNoise(u*2.2+phase*.42,height*1.95)-.5;
      const stream=shapeNoise(u*5.3+v*.6+phase,v*2.85)-.5;
      let dx=0,dy=0;
      switch(slot) {
        case 1: { // Concentrated, rising plumes: slender stems expand at the tip.
          dx=.023*bulk*Math.sin(u*6.5+v*5+phase)+air*(.026*Math.sin(u*13+v*5)+.10*drift);
          dy=air*(.065+.09*stream)+.018*bulk*Math.sin(u*8+v*4+phase);
          break;
        }
        case 2: { // Coiling vortices: curl from a shared stream function.
          const angle=u*5.7-v*4.1+phase;
          dx=.042*bulk*Math.sin(angle)+.10*air*Math.sin(angle+v*1.9);
          dy=.04*bulk*Math.cos(angle)+.085*air*Math.cos(angle+u*1.2);
          break;
        }
        case 3: { // Crosswind: root stays anchored, loose tongues follow a gust.
          dx=-(.035*bulk+.18*air*air)+.048*air*Math.sin(v*8+u*5+phase);
          dy=.03*bulk*Math.sin(u*10+v*4+phase)+.025*air*drift;
          break;
        }
        case 4: { // Bifurcating folds: turbulent counterflow across each stroke.
          const lean=Math.sin(v*7.5+u*3.2+phase);
          dx=.032*bulk*lean+.085*air*Math.sin(u*15+v*9.5+lean*1.5+phase);
          dy=.028*bulk*Math.sin(u*12-v*5+phase)+.065*air*stream;
          break;
        }
        case 5: { // Concentrated combustion: shorten the plume; molten roots sag.
          dx=.02*bulk*Math.sin(v*8-u*4+phase)+.035*air*drift;
          dy=-.155*air*air+.026*bulk*Math.sin(u*9+v*4+phase);
          // The materials with a crust have weight rather than gaseous roots.
          if(height<.18)dy-=family.crust*.075*smooth((.18-height)/.22)*(.55+.45*Math.sin(u*6+phase));
          break;
        }
        case 6: { // Intermittent flare: broad buoyant waves with a narrow return.
          dx=.03*bulk*Math.sin(u*5+v*3.8+phase)+.075*air*Math.sin(v*4.4+u*7+phase);
          dy=air*(.026+.11*(.5+.5*Math.sin(u*5+v*3.2+phase)))+.029*bulk*Math.sin(u*10-v*4+phase);
          break;
        }
      }
      return [x+dx*family.sway*scale,y+dy*family.stretch*scale];
    },
    shade(p:VariantPixel) {
      const {r,g,b,a,d,nx,ny,u,v,y,x}=p;
      const height=(base.baseline-y)/scale;
      const air=smooth((height-.63)/.72);
      const core=smooth(d/(scale*.055));
      const surface=smooth(d/(scale*.017));
      const edge=1-surface;
      // Elongated turbulent detail: follow the same wind as the geometry.
      const bend=Math.sin(v*4.8+u*3+phase)*.5+.5;
      const filament=shapeNoise(u*26+bend*3+phase,v*4.2)*.71+
        shapeNoise(u*61+bend*5+phase,v*10.5)*.29;
      const coarser=shapeNoise(u*7.4+bend,v*6.2+phase);
      const blue=id==="fireBlue";
      const heat=clamp(blue?(.28*g+.72*r)/255:(g*.83+b*.17)/255);
      // Each regime changes flow and heat distribution rather than hue alone.
      let t=0,opacity=a;
      switch(slot) {
        case 1:t=heat*.64+.29*core+.15*filament-.12*air;break;
        case 2:t=heat*.69+.20*core+.10*Math.sin(u*16+v*9+bend*1.6)+.12*coarser;break;
        case 3:t=heat*.70+.22*core+.13*filament+.05*nx-.10*air;break;
        case 4:t=heat*.66+.23*core+.14*filament+.12*Math.sin(u*27+v*5+bend*2.4);break;
        case 5:t=heat*.68+.25*core+.07*coarser-.14*air;break;
        case 6:t=heat*.67+.22*core+.15*coarser+.075*Math.sin(u*7.7+v*12+phase);break;
      }
      // A crust is cooler than its incandescent fissures, and uses the signed
      // boundary to taper them without painting outside the source flame.
      if(family.crust>0) {
        const ridges=shapeNoise(u*(slot===5?21:15)+bend*1.7,v*(slot===2?17:11)+phase);
        const fracture=1-smooth(Math.abs(ridges-.5)/(slot===4?.055:.039));
        const rock=smooth((coarser-.23)/.65);
        const fissure=fracture*surface;
        t=mix(t,.12+.15*rock+.69*fissure+.1*edge,family.crust*.72);
        if(slot===1||slot===6)t+=fissure*.13;
      }
      if(family.crust===0)t+=.19*core*(1-air)*(.65+.35*filament);
      t=clamp(t);
      let color=paletteColor(family.palette,t);
      // Preserve the authored palette/outline in illustrated and neon flame.
      if(family.ink>0) {
        const lip=Math.exp(-Math.pow((d-scale*.019)/(scale*.008+1),2));
        const tint=.58+family.ink*.25;
        color=[mix(color[0],r,tint),mix(color[1],g,tint),mix(color[2],b,tint)];
        if(id==="fireIllustrated"&&a>130&&d>1) {
          const finish=slot===2||slot===4?Math.pow(filament,3)*.20:.06*filament;
          color=[mix(color[0],255,lip*.25+finish),mix(color[1],224,lip*.27+finish),mix(color[2],70,lip*.16)];
        }
      } else if(id==="fireTorch") {
        // Hot vapor gives way to a cooler blue flame at the root.
        const lower=(1-smooth((height+.02)/.18))*surface*.55;
        color=[mix(color[0],39,lower),mix(color[1],136,lower),mix(color[2],255,lower)];
      } else if(family.crust===0) {
        const white=core*(1-air)*smooth((t-.6)/.4)*.44;
        color=[mix(color[0],255,white),mix(color[1],255,white),mix(color[2],248,white)];
      }
      if(family.ink===0) {
        const diffuse=air*(1-core)*cooling*(1-filament);
        opacity*=1-diffuse*(slot===5?1.35:1);
      }
      // A very small grain follows the optical finish, not the silhouette.
      const grain=(shapeHash(x,y)-.5)*(family.ink===1?2.4:4.6);
      const shade=ny*.65*(family.crust>0?4:1);
      return [color[0]+grain+shade,color[1]+grain+shade,color[2]+grain+shade,opacity];
    },
  });
}
