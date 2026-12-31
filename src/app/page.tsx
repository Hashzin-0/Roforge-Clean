import "./reference-home.css";
import "./home-forge-preloader.css";
import {HomeForgePreloader} from "@/components/home/home-forge-preloader";
import {ReferenceHome} from "@/components/reference/reference-home";
import {getCatalogIndex} from "@/lib/catalog";

export default async function HomePage(){
 const indexes=await Promise.all((["skill","agent","mcp"] as const).map(kind=>getCatalogIndex(kind)));
 return <><HomeForgePreloader/><ReferenceHome counts={indexes.map(index=>index.length)}/></>;
}
