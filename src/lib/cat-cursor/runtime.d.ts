export type CatFrame = {
  x: number;
  y: number;
  scale: number;
  pose: unknown;
};

export type CatController = {
  pointerMove(x: number, y: number, time: number): void;
  pointerLeave(): void;
  press(side: "left" | "right" | "both", x: number, y: number, time: number): void;
  update(seconds: number, time: number): CatFrame;
  setBounds(width: number, height: number): void;
};

export function createCatRuntime(): {
  CatRig: {
    coat: string;
    COATS: Record<string, {animal?: string}>;
    draw(context: CanvasRenderingContext2D, pose: unknown, options: {
      x: number;
      y: number;
      scale: number;
      view: number[];
      coat: string;
    }): void;
  };
  CatClips: {animal: string};
  CatController: {
    create(options: {x: number; y: number; scale: number; reducedMotion: boolean}): CatController;
  };
};
