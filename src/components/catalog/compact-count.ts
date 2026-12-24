const units=["","K","M","B","T","Q"];
export function compactCount(value:number):string{
 const n=Number.isFinite(value)?Math.max(0,Math.floor(value)):0;
 if(n<1000)return String(n);
 const exponent=Math.min(units.length-1,Math.floor(Math.log10(n)/3));
 const scaled=n/1000**exponent;
 const rounded=Math.round(scaled*10)/10;
 if(rounded>=1000&&exponent<units.length-1)return "1"+units[exponent+1];
 return String(rounded).replace(".",",")+units[exponent];
}
