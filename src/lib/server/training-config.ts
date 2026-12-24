import {z} from "zod";
const repo=z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_.-]*\/[a-zA-Z0-9][a-zA-Z0-9_.-]*$/).max(192);
export const trainingConfig=z.object({
 engine:z.enum(["audio","3d"]),
 dataset:repo,
 output:repo,
 samples:z.number().int().min(1).max(1000000),
 batch:z.number().int().min(1).max(50000),
 cycles:z.number().int().min(1).max(1000000).nullable(),
 learningRate:z.number().finite().min(0.000001).max(0.1),
 target:z.number().finite().min(0.01).max(100)
}).strict().refine(x=>x.batch<=x.samples,{message:"O lote deve ser menor ou igual ao total de amostras."});
export type TrainingConfig=z.infer<typeof trainingConfig>;
