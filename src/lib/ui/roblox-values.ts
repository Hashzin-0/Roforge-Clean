import { z } from "zod";
import { robloxEnumToken } from "./roblox-enums";

const finiteNumber = z.number().finite();
const normalizedComponent = finiteNumber.min(0).max(1);

const UDimComponentsSchema = z.object({
  scale: finiteNumber,
  offset: finiteNumber
}).strict();

const RectSchema = z.object({
  type: z.literal("Rect"),
  min: z.object({ x: finiteNumber, y: finiteNumber }).strict(),
  max: z.object({ x: finiteNumber, y: finiteNumber }).strict()
}).strict();

const Color3Schema = z.object({
  type: z.literal("Color3"),
  r: normalizedComponent,
  g: normalizedComponent,
  b: normalizedComponent
}).strict();

const NumberSequenceKeypointSchema = z.object({
  time: normalizedComponent,
  value: finiteNumber,
  envelope: finiteNumber.min(0).default(0)
}).strict();

const ColorSequenceKeypointSchema = z.object({
  time: normalizedComponent,
  color: z.object({
    r: normalizedComponent,
    g: normalizedComponent,
    b: normalizedComponent
  }).strict()
}).strict();

function validateSequenceTimes(
  keypoints: Array<{ time: number }>,
  context: z.RefinementCtx
) {
  if (keypoints[0]?.time !== 0) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: [0, "time"], message: "A sequência deve começar em time 0." });
  }
  if (keypoints[keypoints.length - 1]?.time !== 1) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: [keypoints.length - 1, "time"], message: "A sequência deve terminar em time 1." });
  }
  for (let index = 1; index < keypoints.length; index += 1) {
    if (keypoints[index].time <= keypoints[index - 1].time) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: [index, "time"], message: "Os tempos dos keypoints devem estar em ordem estritamente crescente." });
    }
  }
}

const NumberSequenceSchema = z.object({
  type: z.literal("NumberSequence"),
  keypoints: z.array(NumberSequenceKeypointSchema).min(2).max(20)
    .superRefine(validateSequenceTimes)
}).strict();

const ColorSequenceSchema = z.object({
  type: z.literal("ColorSequence"),
  keypoints: z.array(ColorSequenceKeypointSchema).min(2).max(20)
    .superRefine(validateSequenceTimes)
}).strict();

const TypedRobloxValueSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("UDim"),
    scale: finiteNumber,
    offset: finiteNumber
  }).strict(),
  z.object({
    type: z.literal("UDim2"),
    x: UDimComponentsSchema,
    y: UDimComponentsSchema
  }).strict(),
  z.object({
    type: z.literal("Vector2"),
    x: finiteNumber,
    y: finiteNumber
  }).strict(),
  Color3Schema,
  z.object({
    type: z.literal("EnumItem"),
    enumType: z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/),
    value: z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/)
  }).strict(),
  NumberSequenceSchema,
  ColorSequenceSchema,
  RectSchema
]);

export const RobloxPropertyValueSchema = z.union([
  z.string(),
  finiteNumber,
  z.boolean(),
  TypedRobloxValueSchema
]);

export type RobloxPropertyValue = z.infer<typeof RobloxPropertyValueSchema>;

export function matchesRobloxPropertyType(
  propertyType: string,
  value: RobloxPropertyValue
): boolean {
  switch (propertyType) {
    case "string":
      return typeof value === "string";
    case "number":
      return typeof value === "number";
    case "boolean":
      return typeof value === "boolean";
    case "UDim":
    case "UDim2":
    case "Vector2":
    case "Rect":
    case "Color3":
    case "NumberSequence":
    case "ColorSequence":
      return typeof value === "object" && value.type === propertyType;
    default: {
      const enumMatch = /^Enum\.([A-Za-z_][A-Za-z0-9_]*)$/.exec(propertyType);
      if (enumMatch) {
        return typeof value === "object" &&
          value.type === "EnumItem" &&
          value.enumType === enumMatch[1] &&
          robloxEnumToken(value.enumType, value.value) !== undefined;
      }
      // Unknown metadata types remain permissive until their serializers are implemented.
      return true;
    }
  }
}
