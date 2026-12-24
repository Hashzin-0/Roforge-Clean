"use client";
import {useRef,useState} from "react";
import {loadCatalogShelfPage} from "@/app/catalogo/actions";
import type {CatalogShelfKind,ShelfPage} from "@/lib/catalog-shelf-pagination";
import {ResourceCarousel} from "./resource-carousel";

type Props = {kind:CatalogShelfKind;title:string;description:string;href:string;initial:ShelfPage};
export function CatalogShelf({kind,title,description,href,initial}:Props) {
  const [page,setPage] = useState(initial);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState(false);
  const busy = useRef(false);
  async function loadMore() {
    if (busy.current || page.nextOffset === null) return;
    busy.current = true;
    setLoading(true);
    setError(false);
    try {
      const next = await loadCatalogShelfPage({kind,offset:page.nextOffset});
      setPage(current=>({items:[...current.items,...next.items],total:next.total,nextOffset:next.nextOffset}));
    } catch {
      setError(true);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }
  return <ResourceCarousel title={title} description={description} viewAllHref={href}
    items={page.items} onLoadMore={page.nextOffset===null?undefined:loadMore} loading={loading} loadError={error}/>;
}
