"use client";
import {useId} from "react";
import {ArrowDownUp,ChevronDown,Grid2X2,LayoutList,PanelsTopLeft,Star} from "lucide-react";
import {catalogSortOptions,type CatalogSort} from "@/lib/catalog-order";

export type CatalogView="grid"|"lst"|"carousel";
const views=[
 {value:"grid",label:"Grade",Icon:Grid2X2},
 {value:"lst",label:"Lista",Icon:LayoutList},
 {value:"carousel",label:"Carrossel",Icon:PanelsTopLeft},
] as const;

export function ReferenceCatalogOptions({view,sort,favorites,onView,onSort,onFavorites}:{
 view:CatalogView;sort:CatalogSort;favorites:boolean;
 onView:(view:CatalogView)=>void;onSort:(sort:CatalogSort)=>void;onFavorites:()=>void;
}){
 const layout=useId(),ordering=useId(),selected=views.find(option=>option.value===view)!;
 const sortLabel=catalogSortOptions.find(option=>option[0]===sort)?.[1];
 return <div className="rf-search-pills" role="group" aria-label="Opções do catálogo">
  <div className="rf-search-pill">
   <span className="rf-search-pill-glyph" aria-hidden="true"><selected.Icon size={16} aria-hidden="true"/></span><span aria-hidden="true">{selected.label}</span><ChevronDown size={12} aria-hidden="true"/>
   <label htmlFor={layout} className="rf-showcase-sr">Layout do catálogo</label>
   <select id={layout} value={view} onChange={event=>{const next=views.find(option=>option.value===event.target.value);if(next)onView(next.value);}}>
    {views.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
   </select>
  </div>
  <div className="rf-search-pill">
   <span className="rf-search-pill-glyph" aria-hidden="true"><ArrowDownUp size={16} aria-hidden="true"/></span><span aria-hidden="true">{sortLabel}</span><ChevronDown size={12} aria-hidden="true"/>
   <label htmlFor={ordering} className="rf-showcase-sr">Ordenar catálogo</label>
   <select id={ordering} value={sort} onChange={event=>{const next=catalogSortOptions.find(([value])=>value===event.target.value);if(next)onSort(next[0]);}}>
    {catalogSortOptions.map(([value,label])=><option key={value} value={value}>{label}</option>)}
   </select>
  </div>
  <button type="button" className="rf-search-pill rf-search-favorites" onClick={onFavorites} aria-pressed={favorites} aria-label="Favoritos">
   <span className="rf-search-pill-glyph" aria-hidden="true"><Star size={16} aria-hidden="true"/></span><span>Favoritos</span>
  </button>
 </div>;
}
