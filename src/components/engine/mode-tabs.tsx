import Link from "next/link";
import {Blocks,Gamepad2,Cuboid,ScanLine} from "lucide-react";
const tabs=[{id:"interfaces",label:"Interfaces",Icon:Blocks},{id:"editor",label:"Editor",Icon:Gamepad2},{id:"geracao",label:"Geração",Icon:Cuboid},{id:"halftone",label:"Halftone",Icon:ScanLine}] as const;
export function EngineModeTabs({active}:{active:"interfaces"|"editor"|"geracao"|"halftone"}){return <nav className="engine-mode-tabs" aria-label="Modos da Engine">{tabs.map(({id,label,Icon})=><Link key={id} href={"/engines?tab="+id} aria-current={active===id?"page":undefined} className={active===id?"selected":""}><Icon size={16}/>{label}</Link>)}</nav>;}
