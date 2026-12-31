/** Uncached UTC time source. The response contains no user data. */
export function GET(){
 const receivedAtMs=Date.now(),sentAtMs=Date.now();
 return Response.json({receivedAtMs,sentAtMs},{headers:{
  "Cache-Control":"no-store, max-age=0, must-revalidate",
  "CDN-Cache-Control":"no-store",
  "Vercel-CDN-Cache-Control":"no-store"
 }});
}
