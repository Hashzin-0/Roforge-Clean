"use client";

import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent} from "react";
import {GripVertical,Sparkles} from "lucide-react";
import {clampViradaPosition,initialViradaPosition,viradaDragPoint,type Bounds,type ControlSize,type Point} from "./admin-virada-preview-position";
import {getNewYearAudio} from "./new-year-audio";
import styles from "./admin-virada-preview.module.css";

function viewport():Bounds{
  const visual=window.visualViewport;
  return visual?{left:visual.offsetLeft,top:visual.offsetTop,width:visual.width,height:visual.height}
    :{left:0,top:0,width:window.innerWidth,height:window.innerHeight};
}
function sizeOf(element:HTMLElement|null):ControlSize{
  return {width:element?.offsetWidth??76,height:element?.offsetHeight??44};
}
type Gesture={id:number;origin:Point;start:Point;moved:boolean};
export function AdminViradaPreviewControl({busy,onPreview}:{busy:boolean;onPreview:()=>void}){
  const ref=useRef<HTMLDivElement>(null),gesture=useRef<Gesture|null>(null);
  const [position,setPosition]=useState<Point|null>(null);
  const [moving,setMoving]=useState(false);
  const current=useRef<Point|null>(null);
  const move=(point:Point)=>{current.current=point;setPosition(point);};
  useEffect(()=>{
    const sync=()=>{
      const bounds=viewport(),size=sizeOf(ref.current);
      move(current.current?clampViradaPosition(current.current,bounds,size):initialViradaPosition(bounds,size));
    };
    sync();
    window.addEventListener("resize",sync);
    const visual=window.visualViewport;
    visual?.addEventListener("resize",sync);visual?.addEventListener("scroll",sync);
    return ()=>{
      window.removeEventListener("resize",sync);
      visual?.removeEventListener("resize",sync);visual?.removeEventListener("scroll",sync);
    };
  },[]);
  const down=(e:PointerEvent<HTMLButtonElement>)=>{
    if(gesture.current||e.button!==0||!e.isPrimary)return;
    const start={x:e.clientX,y:e.clientY};
    const origin=current.current??initialViradaPosition(viewport(),sizeOf(ref.current));
    gesture.current={id:e.pointerId,origin,start,moved:false};
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const drag=(e:PointerEvent<HTMLButtonElement>)=>{
    const g=gesture.current;if(!g||g.id!==e.pointerId)return;
    const point={x:e.clientX,y:e.clientY},delta=viradaDragPoint(g.origin,g.start,point,viewport(),sizeOf(ref.current));
    if(!g.moved&&!delta)return;
    g.moved=true;setMoving(true);
    move(delta??clampViradaPosition({x:g.origin.x+point.x-g.start.x,y:g.origin.y+point.y-g.start.y},viewport(),sizeOf(ref.current)));
    e.preventDefault();
  };
  const end=(e:PointerEvent<HTMLButtonElement>)=>{
    if(gesture.current?.id!==e.pointerId)return;
    gesture.current=null;setMoving(false);
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const keyboard=(e:KeyboardEvent<HTMLButtonElement>)=>{
    const offsets:Record<string,Point>={ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1}};
    const vector=offsets[e.key];if(!vector)return;
    e.preventDefault();
    const bounds=viewport(),size=sizeOf(ref.current),origin=current.current??initialViradaPosition(bounds,size),step=e.shiftKey?24:8;
    move(clampViradaPosition({x:origin.x+vector.x*step,y:origin.y+vector.y*step},bounds,size));
  };
  return <div ref={ref} className={styles.control} data-virada-preview data-moving={moving?"true":"false"}
    role="group" aria-label="Prévia administrativa da virada do ano"
    style={position?{left:position.x,top:position.y,right:"auto",bottom:"auto"}:undefined}>
    <button type="button" className={styles.handle} aria-label="Mover prévia da virada (arraste ou use as setas)"
      title="Arraste para mover" onPointerDown={down} onPointerMove={drag} onPointerUp={end} onPointerCancel={end}
      onLostPointerCapture={end} onKeyDown={keyboard}>
      <GripVertical aria-hidden="true" size={15}/>
    </button>
    <button type="button" className={styles.trigger} title="Testar a virada de Ano Novo" aria-label="Testar animação da virada de Ano Novo"
      aria-busy={busy} disabled={busy} onClick={event=>{
        // Unlock while this trusted gesture is still active, before the
        // server-side authorization round trip. No sound is played here.
        void getNewYearAudio().unlock(event.nativeEvent);onPreview();
      }}>
      <Sparkles aria-hidden="true" size={19}/>
    </button>
  </div>;
}

