// Normalized vertices exported by Goduix. Absolute canvas positions are
// expressed relative to the supplied 300 × 302.30 avatar box.
export const AVATAR_OUTLINE = [
 [0,24.81],[.48,19.97],[1.33,16.83],[3.35,12.40],[5.17,9.71],[7.32,7.27],[11.11,4.18],
 [13.94,2.56],[18.53,.85],[21.74,.21],[25,0],[75,0],[79.88,.48],[84.57,1.89],[87.50,3.32],
 [90.22,5.13],[93.80,8.45],[95.79,11.03],[97.42,13.84],[99.15,18.39],[99.79,21.57],
 [100,24.81],[100,67.25],[82.51,67.25],[67,82.64],[67,90.76],[66.85,92.93],[66.42,94.81],
 [65.69,96.39],[64.67,97.69],[63.36,98.70],[61.77,99.42],[59.88,99.86],[57.69,100],
 [25,100],[20.12,99.52],[15.43,98.11],[12.50,96.68],[9.78,94.87],[7.32,92.73],
 [5.17,90.29],[2.58,86.16],[1.33,83.17],[.48,80.03],[0,75.19],
] as const;

export const CORD_TILE_OUTLINE = "M45 0H85A15 15 0 0 1 100 15V50A50 50 0 0 1 50 100H0V45Z";
export const CORD_TILE_BOX = { x:70, y:212.30/302.30*100, width:30, height:90/302.30*100 };
export const AVATAR_BORDER = "#78c9e7";
export const AVATAR_SURFACE = "#233147";

type Point = readonly [number,number];
const asPath = (points:readonly Point[]) => points.map(([x,y],i)=>`${i===0?"M":"L"}${Number(x.toFixed(3))} ${Number(y.toFixed(3))}`).join("")+"Z";
const normal = (start:Point,end:Point):Point => {
 const dx=end[0]-start[0],dy=end[1]-start[1],length=Math.hypot(dx,dy);
 return [-dy/length,dx/length];
};

// Offset the second stroke along adjacent edge normals, including at the
// concave notch. Scaling about the centre would move the cutout out of place.
function inset(points:readonly Point[],amount:number):Point[]{
 return points.map((p,i)=>{
  const a=normal(points[(i+points.length-1)%points.length],p),b=normal(p,points[(i+1)%points.length]);
  const m=amount/(1+a[0]*b[0]+a[1]*b[1]);
  return [p[0]+(a[0]+b[0])*m,p[1]+(a[1]+b[1])*m];
 });
}

export const AVATAR_PATH=asPath(AVATAR_OUTLINE);
export const AVATAR_INNER_PATH=asPath(inset(AVATAR_OUTLINE,2.15));
