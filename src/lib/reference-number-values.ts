export function lowerMetric(value:number,original:number,heldPulses:number){
 const pressure=Math.min(1,Math.max(0,(heldPulses-2)/8));
 const damage=1+Math.floor(Math.max(0,original)*pressure*pressure/16);
 return Math.max(Number.MIN_SAFE_INTEGER,value-damage);
}

export function recoverMetric(value:number,original:number){
 if(value>=original)return original;
 return Math.min(original,value+Math.max(1,Math.ceil((original-value)/10)));
}
