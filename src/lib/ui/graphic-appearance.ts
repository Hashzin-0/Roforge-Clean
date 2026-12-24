import { z } from "zod";
import { GraphicMaskPathSchema } from "./graphic-mask-path";

/**
 * Independent visual authoring data. These are not Roblox instance properties.
 * Native primitives are preserved and only unsupported fragments are baked.
 */
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const positive = z.number().finite().min(0).max(128);
const stop = z.object({ at: z.number().finite().min(0).max(1), color, opacity: z.number().finite().min(0).max(1).default(1) }).strict();
const gradientStops = z.array(stop).min(2).max(12).superRefine((stops, ctx) => { for (let i = 1; i < stops.length; i++) if (stops[i].at <= stops[i - 1].at) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [i, "at"], message: "Stops devem estar ordenados e não repetidos." }); });

export const GraphicFillSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("solid"), color, opacity: z.number().finite().min(0).max(1).default(1) }).strict(),
  z.object({ kind: z.literal("linear"), angle: z.number().finite().min(-360).max(360).default(0),
    stops: gradientStops, opacity: z.number().finite().min(0).max(1).default(1) }).strict(),
  z.object({ kind: z.literal("radial"), centerX: z.number().finite().min(0).max(1).default(0.5), centerY: z.number().finite().min(0).max(1).default(0.5),
    stops: gradientStops, opacity: z.number().finite().min(0).max(1).default(1) }).strict(),
  z.object({ kind: z.literal("conic"), angle: z.number().finite().min(-360).max(360).default(0),
    stops: gradientStops, opacity: z.number().finite().min(0).max(1).default(1) }).strict(),
  z.object({ kind: z.literal("pattern"), pattern: z.enum(["dots", "lines", "grid", "checker", "noise"]),
    color, background: color, spacing: positive.min(2).max(64).default(12),
    opacity: z.number().finite().min(0).max(1).default(1) }).strict()
]);
export type GraphicFill = z.infer<typeof GraphicFillSchema>;

export const GraphicFilterSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("blur"), radius: positive.min(0).max(48) }).strict(),
  z.object({ kind: z.literal("glow"), color, radius: positive.min(0).max(48), strength: z.number().finite().min(0).max(1).default(0.8) }).strict(),
  z.object({ kind: z.literal("bevel"), depth: positive.min(0).max(24), highlight: color, shadow: color, angle: z.number().finite().min(-360).max(360).default(45) }).strict(),
  z.object({ kind: z.literal("glitch"), amount: z.number().finite().min(0).max(1), bands: z.number().int().min(2).max(64), seed: z.number().int().min(0).max(65535) }).strict(),
  z.object({ kind: z.literal("grain"), amount: z.number().finite().min(0).max(1), scale: z.number().finite().min(1).max(32).default(3) }).strict()
]);
export type GraphicFilter = z.infer<typeof GraphicFilterSchema>;

export const GraphicAppearanceSchema = z.object({
  fills: z.array(GraphicFillSchema).max(8).default([]),
  filters: z.array(GraphicFilterSchema).max(8).default([]),
  blendMode: z.enum(["normal", "multiply", "screen", "overlay", "darken", "lighten"]).default("normal"),
  opacity: z.number().finite().min(0).max(1).default(1),
  mask: z.enum(["none", "shape", "alpha"]).default("none"),
  maskPath: GraphicMaskPathSchema.optional(),
  clipChildren: z.boolean().default(false)
}).strict();
export type GraphicAppearance = z.infer<typeof GraphicAppearanceSchema>;

export function defaultGraphicAppearance(): GraphicAppearance {
  return { fills: [], filters: [], blendMode: "normal", opacity: 1, mask: "none", clipChildren: false };
}
