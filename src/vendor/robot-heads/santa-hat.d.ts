export function santaHatFrames(yaw:number,pitch:number):Array<[number,number,number]>;
export function santaHatMetrics<T extends {unit:number;padSide:number;padTop:number;padBottom:number;cx:number;cy:number}>(metrics:T,image:HTMLImageElement|null):T;
export function drawSantaHat(ctx:CanvasRenderingContext2D,image:HTMLImageElement,project:(x:number,y:number,z:number)=>number[],unit:number,pose:{yaw:number;pitch:number;roll:number;sx:number;sy:number},tone:number[],pulse:number):void;
export function loadSantaHat():Promise<HTMLImageElement>;
