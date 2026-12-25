import {z} from "zod";
import {smokeSource} from "@/lib/server/training-sources";

const repo=z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_.-]*\/[a-zA-Z0-9][a-zA-Z0-9_.-]*$/,"Use o formato autor/repositório.").max(192);
const rawTraining=z.object({
 executor:z.enum(["local","actions"]).default("local"),
 engine:z.enum(["audio","3d"]),
 mode:z.enum(["features","native"]).default("features"),
 dataset:z.union([repo,z.literal("")]).default(""),
 output:repo,
 samples:z.number().int().min(1).max(1000000),
 testSamples:z.number().int().min(1).max(1000000).default(24),
 validationSamples:z.number().int().min(1).max(1000000).default(5),
 batch:z.number().int().min(1).max(50000),
 cycles:z.number().int().min(1).max(1000000).nullable(),
 learningRate:z.number().finite().min(0.000001).max(0.1),
 target:z.number().finite().min(0.01).max(100)
}).strict();

export const trainingConfig=rawTraining.superRefine((x,ctx)=>{
 const issue=(key:keyof typeof x,message:string)=>ctx.addIssue({code:"custom",path:[key],message});
 if(x.batch>x.samples)issue("batch","O lote deve ser menor ou igual ao total de amostras.");
 if(x.mode==="features"&&(!x.dataset||x.dataset===smokeSource.repo)){
  if(x.samples>smokeSource.train)issue("samples","O conjunto de fumaça tem 96 linhas de treino.");
  if(x.testSamples>smokeSource.test)issue("testSamples","O conjunto de fumaça tem 24 linhas de teste.");
 }
 if(x.mode==="native"){
  if(x.engine==="audio")issue("mode","O áudio nativo está indisponível: o refinador antigo acessa o teste durante os ciclos.");
  if(x.engine==="3d"&&x.batch!==1)issue("batch","3D nativo usa lote 1.");
  if(x.engine==="3d"&&x.learningRate>0.001)issue("learningRate","3D nativo usa taxa de até 0,001.");
 }
});
export type TrainingConfig=z.infer<typeof trainingConfig>;

/** Make a new paused-at-boundary snapshot; never mutate or re-open the scored run. */
export function continuationSnapshot(previous:{status:string;error?:string|null;cycle:number;config:unknown;metrics:unknown},cycles:unknown){
 if(previous.status!=="failed"||!previous.error?.startsWith("Limite de ciclos")||
    typeof cycles!=="number"||!Number.isInteger(previous.cycle)||previous.cycle<1||
    cycles<=previous.cycle||!previous.metrics||typeof previous.metrics!=="object"||
    !previous.config||typeof previous.config!=="object")return null;
 const parsed=trainingConfig.safeParse({...previous.config,cycles});
 if(!parsed.success)return null;
 const metrics={...previous.metrics} as Record<string,unknown>;
 const isSha=(value:unknown)=>typeof value==="string"&&/^[a-f0-9]{40}$/.test(value);
 if(typeof metrics.checkpoint!=="string"||!metrics.checkpoint.startsWith("runs/")||
    !isSha(metrics.datasetRevision)||"testSimilarity" in metrics)return null;
 if(parsed.data.mode==="native"){
  if(metrics.trainingPolicy!=="native-validation-first-v2"||metrics.nativeEvalPhase==="test"||
      typeof metrics.nativeResume!=="string"||!isSha(metrics.engineRevision))return null;
 }else{
  const progress=metrics.progress as {phase?:unknown}|undefined;
  if(progress?.phase==="test")return null;
  metrics.progress={phase:"train",offset:0,error:0,reference:0};
 }
 delete metrics.retryCount;
 return {config:parsed.data,metrics,cycle:previous.cycle};
}
