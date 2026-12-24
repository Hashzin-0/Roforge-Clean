import {z} from "zod";
const repo=z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_.-]*\/[a-zA-Z0-9][a-zA-Z0-9_.-]*$/).max(192);
export const trainingConfig=z.object({
 executor:z.enum(["local","actions"]).default("local"),
 engine:z.enum(["audio","3d"]),
 mode:z.enum(["features","native"]).default("features"),
 dataset:repo,
 output:repo,
 samples:z.number().int().min(1).max(1000000),
 testSamples:z.number().int().min(1).max(1000000).default(1000),
 batch:z.number().int().min(1).max(50000),
 cycles:z.number().int().min(1).max(1000000).nullable(),
 learningRate:z.number().finite().min(0.000001).max(0.1),
 target:z.number().finite().min(0.01).max(100)
}).strict().refine(x=>x.batch<=x.samples,{message:"O lote deve ser menor ou igual ao total de amostras."})
 .refine(x=>x.executor!=="actions"||x.mode==="features",{message:"Actions aceita apenas o adaptador vetorial em CPU."})
 .refine(x=>x.mode!=="native"||(x.engine==="audio"?x.samples===100000&&x.testSamples===50000&&x.batch===256&&x.learningRate<=0.01:x.batch===1&&x.learningRate<=0.001),
  {message:"Áudio nativo usa 100000 treinos, 50000 referências de teste e lote 256; 3D usa lote 1 e taxa até 0,001."});
export type TrainingConfig=z.infer<typeof trainingConfig>;
