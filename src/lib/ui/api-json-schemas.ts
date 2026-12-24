import { z } from "zod";
import { UiDocumentSchema, UiNodeSchema } from "./schema";
import { UiApiBatchSchema, UiApiCreateSchema, UiApiOperationSchema, type EngineDimension } from "./api-operations";

type JsonSchema = Record<string, unknown>;
const spatialOnly = new Set(["setSpatial3d", "addPart", "replacePart", "removePart", "setCamera"]);
function fromZod(input: z.ZodTypeAny, depth = 0): JsonSchema {
  if (depth > 64) return { description: "Profundidade máxima de serialização" };
  const next = (schema: z.ZodTypeAny) => fromZod(schema, depth + 1);
  if (input instanceof z.ZodOptional || input instanceof z.ZodDefault ||
      input instanceof z.ZodNullable) {
    const inner = input instanceof z.ZodOptional ? input.unwrap() :
      input instanceof z.ZodDefault ? input._def.innerType : input.unwrap();
    const converted = next(inner);
    return input instanceof z.ZodNullable ? { anyOf: [converted, { type: "null" }] } : converted;
  }
  if (input instanceof z.ZodEffects) return next(input.innerType());
  if (input instanceof z.ZodLazy) {
    if (input === UiNodeSchema) return { $ref: "#/$defs/UiNode" };
    return next(input.schema);
  }
  if (input instanceof z.ZodLiteral) return { const: input.value, type: typeof input.value };
  if (input instanceof z.ZodEnum) return { type: "string", enum: [...input.options] };
  if (input instanceof z.ZodBoolean) return { type: "boolean" };
  if (input instanceof z.ZodString) {
    const output: JsonSchema = { type: "string" };
    for (const check of input._def.checks) {
      if (check.kind === "min") output.minLength = check.value;
      if (check.kind === "max") output.maxLength = check.value;
      if (check.kind === "regex") output.pattern = check.regex.source;
      if (check.kind === "email") output.format = "email";
      if (check.kind === "url") output.format = "uri";
    }
    return output;
  }
  if (input instanceof z.ZodNumber) {
    const output: JsonSchema = { type: "number" };
    for (const check of input._def.checks) {
      if (check.kind === "int") output.type = "integer";
      if (check.kind === "min") output[check.inclusive ? "minimum" : "exclusiveMinimum"] = check.value;
      if (check.kind === "max") output[check.inclusive ? "maximum" : "exclusiveMaximum"] = check.value;
    }
    return output;
  }
  if (input instanceof z.ZodArray) {
    const output: JsonSchema = { type: "array", items: next(input.element) };
    if (input._def.minLength) output.minItems = input._def.minLength.value;
    if (input._def.maxLength) output.maxItems = input._def.maxLength.value;
    return output;
  }
  if (input instanceof z.ZodRecord) return { type: "object", additionalProperties: next(input.valueSchema) };
  if (input instanceof z.ZodDiscriminatedUnion || input instanceof z.ZodUnion) {
    return { oneOf: [...input.options].map(option => next(option)) };
  }
  if (input instanceof z.ZodObject) {
    const shape = input.shape as Record<string, z.ZodTypeAny>;
    const props = Object.fromEntries(Object.entries(shape).map(([key, value]) => [key, next(value)]));
    const required = Object.entries(shape).filter(([, value]) => !value.isOptional()).map(([key]) => key);
    return { type: "object", properties: props, ...(required.length ? { required } : {}),
      ...(input._def.unknownKeys === "strict" ? { additionalProperties: false } : {}) };
  }
  return {};
}
export function engineJsonSchemas(dimension: EngineDimension) {
  const node = fromZod(UiNodeSchema instanceof z.ZodLazy ? UiNodeSchema.schema : UiNodeSchema);
  const document = fromZod(UiDocumentSchema);
  const create = fromZod(UiApiCreateSchema);
  const operations = fromZod(UiApiOperationSchema);
  const batch = fromZod(UiApiBatchSchema);
  if (dimension === "2d") {
    const choices = operations.oneOf as JsonSchema[];
    operations.oneOf = choices.filter(choice => {
      const fields = choice.properties as Record<string, JsonSchema> | undefined;
      return !spatialOnly.has(String(fields?.op?.const ?? ""));
    });
    const props = create.properties as Record<string, unknown>;
    for (const field of ["spatial3d", "spatialParts", "gameplayCamera"]) delete props[field];
  }
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    dimension,
    $defs: { UiNode: node, UiDocument: document, UiApiCreate: create,
      UiApiOperation: operations, UiApiBatch: batch },
    note: "Gerado diretamente dos schemas Zod. Regras semânticas de integridade e contexto espacial são verificadas pelo servidor.",
    endpoints: { create: "/api/" + (dimension === "2d" ? "v2" : "v2.5") + "/ui/create",
      operations: "/api/" + (dimension === "2d" ? "v2" : "v2.5") + "/ui/operations" }
  };
}
