"use client";

import {useEffect, useRef, useState} from "react";
import {readVisualPreferences, type CursorPet} from "@/lib/visual-preferences";

/** Decorative canvas only. Native pointer, links, scrolling and touch gestures remain usable. */
export function CursorPetEffect() {
 const canvasRef = useRef<HTMLCanvasElement>(null);
 const [pet, setPet] = useState<CursorPet>("off");

 useEffect(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sync = () => {
   const preferences = readVisualPreferences();
   setPet(preferences.motion && !reduced.matches ? preferences.cursorPet : "off");
  };
  sync();
  reduced.addEventListener("change", sync);
  window.addEventListener("storage", sync);
  window.addEventListener("roforge-visual-preferences", sync);
  return () => {
   reduced.removeEventListener("change", sync);
   window.removeEventListener("storage", sync);
   window.removeEventListener("roforge-visual-preferences", sync);
  };
 }, []);

 useEffect(() => {
  if (pet === "off") return;
  const canvas = canvasRef.current;
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return;
  let disposed = false;
  let cleanup: (() => void) | undefined;

  void import("@/lib/cat-cursor/runtime").then(({createCatRuntime}) => {
   if (disposed) return;
   const {CatRig, CatClips, CatController} = createCatRuntime();
   const coat = CatRig.COATS[pet];
   if (!coat) return;
   CatRig.coat = pet;
   CatClips.animal = coat.animal || "cat";
   let width = window.innerWidth;
   let height = window.innerHeight;
   const controller = CatController.create({x: width / 2, y: height / 2, scale: .65, reducedMotion: false});
   let frame = 0;
   let last = 0;
   let visible = false;
   let touchId: number | null = null;
   let touchStart: {x: number; y: number} | null = null;
   let moved = false;
   let releaseTimer: ReturnType<typeof setTimeout> | undefined;
   const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    controller.setBounds(width, height);
   };
   const clear = () => context.clearRect(0, 0, width, height);
   const stop = () => {
    clearTimeout(releaseTimer);
    visible = false;
    touchId = null;
    touchStart = null;
    controller.pointerLeave();
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    clear();
   };
   const draw = (time: number) => {
    frame = 0;
    if (!visible || document.hidden) { last = 0; return; }
    const dt = last ? Math.min((time - last) / 1000, .05) : 1 / 60;
    last = time;
    const state = controller.update(dt, time);
    clear();
    CatRig.draw(context, state.pose, {
     x: state.x, y: state.y, scale: state.scale,
     view: [0, 0, width, height], coat: pet
    });
    frame = requestAnimationFrame(draw);
   };
   const move = (event: PointerEvent) => {
    if (event.pointerType === "touch" && event.pointerId !== touchId) return;
    if (event.pointerType === "touch" && touchStart &&
        Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y) > 10) moved = true;
    const y = event.clientY - (event.pointerType === "touch" ? 44 : 0);
    controller.pointerMove(event.clientX, Math.max(0, y), performance.now());
    visible = true;
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
   };
   const down = (event: PointerEvent) => {
    clearTimeout(releaseTimer);
    if (event.pointerType === "touch") {
     if (touchId !== null) return;
     touchId = event.pointerId;
     touchStart = {x: event.clientX, y: event.clientY};
     moved = false;
    }
    move(event);
    if (event.pointerType !== "touch") {
     const side = event.button === 2 ? "right" : event.button === 1 ? "both" : "left";
     controller.press(side, event.clientX, event.clientY, performance.now());
    }
   };
   const up = (event: PointerEvent) => {
    if (event.pointerType !== "touch" || event.pointerId !== touchId) return;
    if (!moved && event.type === "pointerup") {
     controller.press("left", event.clientX, Math.max(0, event.clientY - 44), performance.now());
     touchId = null;
     touchStart = null;
     releaseTimer = setTimeout(stop, 650);
    } else stop();
   };
   const leave = (event: PointerEvent) => {
    if (event.pointerType !== "touch" && !event.relatedTarget) stop();
   };
   const visibility = () => { if (document.hidden) stop(); };
   resize();
   window.addEventListener("resize", resize);
   window.addEventListener("pointermove", move, {passive: true});
   window.addEventListener("pointerdown", down, {passive: true});
   window.addEventListener("pointerup", up, {passive: true});
   window.addEventListener("pointercancel", up, {passive: true});
   window.addEventListener("pointerout", leave, {passive: true});
   window.addEventListener("blur", stop);
   document.addEventListener("visibilitychange", visibility);
   cleanup = () => {
    stop();
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerdown", down);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    window.removeEventListener("pointerout", leave);
    window.removeEventListener("blur", stop);
    document.removeEventListener("visibilitychange", visibility);
   };
  }).catch(() => {
   // A failed optional animation must never interrupt navigation.
  });
  return () => { disposed = true; cleanup?.(); };
 }, [pet]);

 return pet === "off" ? null : <canvas ref={canvasRef} aria-hidden="true" style={{
  position: "fixed", inset: 0, width: "100vw", height: "100dvh",
  pointerEvents: "none", zIndex: 90
 }}/>;
}
