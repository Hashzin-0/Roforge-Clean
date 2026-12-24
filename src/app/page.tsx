import "./reference-home.css";
import {ReferenceHome} from "@/components/reference/reference-home";
import {getCatalogIndex} from "@/lib/catalog";

export default async function HomePage(){
 const indexes=await Promise.all((["skill","agent","mcp"] as const).map(kind=>getCatalogIndex(kind)));
 return <ReferenceHome counts={indexes.map(index=>index.length)}/>;
}
