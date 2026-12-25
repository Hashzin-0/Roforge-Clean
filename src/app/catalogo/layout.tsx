import type {Metadata} from "next";
import type {ReactNode} from "react";

export const metadata:Metadata={icons:{icon:{url:"/branding/catalog-blueprint.png",type:"image/png",sizes:"128x128"}}};

export default function CatalogLayout({children}:{children:ReactNode}){
 return children;
}
