import type {CursorPet} from "./visual-preferences";

export const VISUAL_EXPERIENCE_KEY="roforge:visual-experience:v1";
export const VISUAL_EXPERIENCE_EVENT="roforge-visual-experience";
export const visualModes=["light","balanced","full"] as const;
export type VisualMode=typeof visualModes[number];
export const visualFeatures=[
 "cursor","cinematicIntro","vehicle3d","imageShaders","ambientScene","textEffects","cardDepth",
 "cardFeedback","liquidFooter","metricSpectacle","routeCinema",
] as const;
export type VisualFeature=typeof visualFeatures[number];
export type VisualExperience={version:1;mode:VisualMode;overrides:Partial<Record<VisualFeature,boolean>>};
export const defaultVisualExperience:VisualExperience={version:1,mode:"full",overrides:{}};
const defaults:Record<VisualMode,readonly VisualFeature[]>={
 light:[],
 balanced:["textEffects","cardDepth"],
 full:visualFeatures,
};

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
export function parseVisualExperience(input:unknown):VisualExperience {
 let clean=input;
 if(typeof input==="string"){try{clean=JSON.parse(input) as unknown;}catch{return defaultVisualExperience;}}
 if(!object(clean)||clean.version!==1||!visualModes.includes(clean.mode as VisualMode))return defaultVisualExperience;
 const raw=object(clean.overrides)?clean.overrides:{};
 const overrides:VisualExperience["overrides"]={};
 for(const flag of visualFeatures)if(Object.hasOwn(raw,flag)&&typeof raw[flag]==="boolean")overrides[flag]=raw[flag];
 return {version:1,mode:clean.mode as VisualMode,overrides};
}
export function withVisualMode(preferences:VisualExperience,mode:VisualMode):VisualExperience {
 if(mode===preferences.mode)return preferences;
 const overrides=Object.fromEntries(Object.entries(preferences.overrides).filter(([,enabled])=>enabled===false));
 return {...preferences,mode,overrides};
}
type LegacyVisual={motion:boolean;cursorPet?:CursorPet;reducedMotion?:boolean;legacyOverridesPreset?:boolean};
export function resolveVisualExperience(preferences:VisualExperience,legacy:LegacyVisual) {
 const motion=legacy.motion&&!legacy.reducedMotion;
 const configured=(feature:VisualFeature)=>preferences.overrides[feature]??defaults[preferences.mode].includes(feature);
 const cursorUsesLegacy=legacy.legacyOverridesPreset!==false;
 const desired=preferences.overrides.cursor??(cursorUsesLegacy&&legacy.cursorPet!==undefined?
  legacy.cursorPet!=="off":configured("cursor"));
 const species:CursorPet=desired ? (legacy.cursorPet&&legacy.cursorPet!=="off"?legacy.cursorPet:"black") : "off";
 const gates=Object.fromEntries(visualFeatures.map(flag=>[
  flag,flag==="cursor"?motion&&species!=="off":flag==="vehicle3d"?configured(flag):motion&&configured(flag),
 ])) as Record<VisualFeature,boolean>;
 return {preferences,motion,hydrated:true,cursorUsesLegacy,cursorPet:gates.cursor?species:"off" as const,cursorChoice:species,gates};
}
const noEffects=resolveVisualExperience(defaultVisualExperience,{motion:false,cursorPet:"off"});
export const deferredVisualPolicy={...noEffects,hydrated:false,gates:{...noEffects.gates,vehicle3d:false}};
// Pre-paint only typography/style state. Heavy components still check the persisted policy
// synchronously before their first possible import in useVisualExperience().
export const VISUAL_EXPERIENCE_BOOTSTRAP=`(()=>{let mode="full",motion=true,intro=true,ambient=true;try{
 const p=JSON.parse(localStorage.getItem("${VISUAL_EXPERIENCE_KEY}")||"null");
 if(p&&p.version===1&&["light","balanced","full"].includes(p.mode)){
  mode=p.mode;
  const flags=p.overrides||{};
  intro=typeof flags.cinematicIntro==="boolean"?flags.cinematicIntro:mode==="full";
  ambient=typeof flags.ambientScene==="boolean"?flags.ambientScene:mode==="full";
 }
 const prior=JSON.parse(localStorage.getItem("roforge.visual.preferences")||"null");
 if(prior&&prior.motion===false)motion=false;
 }catch{}if(matchMedia("(prefers-reduced-motion: reduce)").matches)motion=false;
 const el=document.documentElement;el.dataset.visualMode=mode;el.dataset.motion=motion?"on":"off";
 // Initial home document only; deep links must remain immediately accessible.
 if(location.pathname==="/"&&!location.hash&&motion&&intro&&ambient){
  el.dataset.forgeIntro="on";
  // Fail open if hydration or the atmosphere renderer cannot load.
  setTimeout(()=>{if(el.dataset.forgeIntro==="on"){el.dataset.forgeIntro="off";el.style.removeProperty("--forge-intro-content");}},7000);
 }
})();`;
