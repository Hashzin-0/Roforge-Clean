/** Seasonal selection is independent of the site's light/dark color scheme. */
export const SEASONAL_STORAGE_KEY="roforge:seasonal-theme:v1";
export const seasonalThemes=["christmas","newYear"] as const;
export type SeasonalTheme=typeof seasonalThemes[number];
export type SeasonalSelection="auto"|"off"|SeasonalTheme;
export type SeasonalPreferences={
 version:1;
 automatic:boolean;
 selection:SeasonalSelection;
 /** A dismissal applies to one occurrence, not to the next year's celebration. */
 dismissed:Partial<Record<SeasonalTheme,number>>;
};
export type SeasonalState={
 preferences:SeasonalPreferences;
 active:SeasonalTheme|null;
 source:"automatic"|"manual"|null;
 occurrence:number|null;
};
export const defaultSeasonalPreferences:SeasonalPreferences={version:1,automatic:true,selection:"auto",dismissed:{}};

export function parseSeasonalPreferences(raw:unknown):SeasonalPreferences{
 let value:unknown=raw;
 if(typeof value==="string"){try{value=JSON.parse(value) as unknown;}catch{return defaultSeasonalPreferences;}}
 if(!value||typeof value!=="object"||Array.isArray(value))return defaultSeasonalPreferences;
 const record=value as Record<string,unknown>;
 if(record.version!==1)return defaultSeasonalPreferences;
 const selection=record.selection;
 const dismissed:SeasonalPreferences["dismissed"]={};
 if(record.dismissed&&typeof record.dismissed==="object"&&!Array.isArray(record.dismissed)){
  const entries=record.dismissed as Record<string,unknown>;
  for(const theme of seasonalThemes){
   const year=entries[theme];
   if(typeof year==="number"&&Number.isInteger(year)&&year>=1900&&year<=9999)dismissed[theme]=year;
  }
 }
 return {version:1,automatic:typeof record.automatic==="boolean"?record.automatic:true,
  selection:selection==="off"||selection==="christmas"||selection==="newYear"?selection:"auto",dismissed};
}

/** Dates are deliberately local to the visitor, including the Dec 31 / Jan 1 pair. */
export function seasonalOccurrence(now:Date):{theme:SeasonalTheme;year:number}|null{
 if(!Number.isFinite(now.getTime()))return null;
 const month=now.getMonth(),day=now.getDate(),year=now.getFullYear();
 if(month===11&&(day===24||day===25))return {theme:"christmas",year};
 if(month===11&&day===31)return {theme:"newYear",year:year+1};
 if(month===0&&day===1)return {theme:"newYear",year};
 return null;
}
export function resolveSeasonalTheme(preferences:SeasonalPreferences,now:Date):SeasonalState{
 const {selection,automatic,dismissed}=preferences;
 if(selection==="christmas"||selection==="newYear")
  return {preferences,active:selection,source:"manual",occurrence:null};
 if(selection==="off"||!automatic)return {preferences,active:null,source:null,occurrence:null};
 const occurrence=seasonalOccurrence(now);
 if(!occurrence||dismissed[occurrence.theme]===occurrence.year)
  return {preferences,active:null,source:null,occurrence:null};
 return {preferences,active:occurrence.theme,source:"automatic",occurrence:occurrence.year};
}
export function dismissAutomaticSeason(state:SeasonalState):SeasonalPreferences{
 if(state.source!=="automatic"||!state.active||state.occurrence===null)return state.preferences;
 return {...state.preferences,dismissed:{...state.preferences.dismissed,[state.active]:state.occurrence}};
}
export function nextLocalMidnight(now:Date):number{
 const next=new Date(now);
 next.setHours(24,0,0,0);
 return next.getTime();
}
