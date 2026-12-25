export function reconcileChipOrder(order:readonly string[],available:readonly string[]) {
 const availableSet=new Set(available);
 return Array.from(new Set([...order.filter(key=>availableSet.has(key)),...available]));
}

export function cycleCatalogChip(order:readonly string[],clicked:string) {
 return order.includes(clicked)?[...order.filter(key=>key!==clicked),clicked]:[...order];
}

export function catalogChipSlots(order:readonly string[],capacity:number,reserveOverflowSlot=false) {
 const limit=Math.max(1,Math.floor(capacity));
 const visibleLimit=reserveOverflowSlot&&order.length>limit?Math.max(1,limit-1):limit;
 return {visible:order.slice(0,visibleLimit),hidden:order.slice(visibleLimit)};
}

export function sealTapAction(pointer:string,disclosed:string|undefined,key:string) {
 return (pointer==="touch"||pointer==="pen")&&disclosed!==key?"disclose":"cycle";
}
