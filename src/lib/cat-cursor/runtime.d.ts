import type {PetRestClip} from "./rest";

export type CatPose = {root: {yaw: number; [key: string]: number}};
type RigPoint = {x:number; y:number; z:number};
export type CatFrame = {
  x: number;
  y: number;
  scale: number;
  pose: CatPose;
  state?: string;
  wakeComplete?: boolean;
};

export type CatController = {
  pointerMove(x: number, y: number, time: number): void;
  pointerLeave(): void;
  scroll(dx:number,dy:number,time:number): void;
  setBodyPosition(x: number, y: number): void;
  settleBody(x: number, y: number): void;
  setRestClip(clip: PetRestClip): void;
  beginRestWake(): boolean;
  finishRestWake(): void;
  meow(loudness?:number): void;
  trigger(clip: "purr360" | "spinFall" | "roll" | "idle" | "sit" | "lieDown" | "sleep" | "wake"): void;
  press(side: "left" | "right" | "both", x: number, y: number, time: number): void;
  update(seconds: number, time: number): CatFrame;
  setBounds(width: number, height: number): void;
};

export function createCatRuntime(): {
  CatRig: {
    coat: string;
    COATS: Record<string, {animal?: string}>;
    solve(pose:CatPose): {head:RigPoint};
    project(point:RigPoint): {x:number;y:number};
    draw(context: CanvasRenderingContext2D, pose: CatPose, options: {
      x: number;
      y: number;
      scale: number;
      view: number[];
      coat: string;
      fx?: boolean;
      shadow?: boolean;
      headOnly?: boolean;
      onSilhouette?: (rings: number[][]) => void;
    }): void;
  };
  CatClips: {animal: string};
  CatController: {
    create(options: {x: number; y: number; scale: number; reducedMotion: boolean; managedRest?: boolean}): CatController;
  };
};
