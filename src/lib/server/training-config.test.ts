import {describe,expect,it} from "vitest";
import {continuationSnapshot,trainingConfig} from "./training-config";
const config={engine:"audio",dataset:"owner/pairs",output:"owner/adapters",samples:100,batch:10,cycles:null,learningRate:0.001,target:99.99};
describe("training configuration",()=>{
 it("accepts continuous runs",()=>expect(trainingConfig.safeParse(config).success).toBe(true));
 it("rejects unsafe repositories and invalid batches",()=>{
  expect(trainingConfig.safeParse({...config,dataset:"https://example.org"}).success).toBe(false);
  expect(trainingConfig.safeParse({...config,batch:101}).success).toBe(false);
  expect(trainingConfig.safeParse({...config,target:101}).success).toBe(false);
 });
});

it("validates the native engine limits",()=>{
 expect(trainingConfig.safeParse({...config,mode:"native",samples:100000,testSamples:50000,batch:256}).success).toBe(false);
 expect(trainingConfig.safeParse({...config,mode:"native"}).success).toBe(false);
 expect(trainingConfig.safeParse({...config,mode:"native",engine:"3d",batch:1}).success).toBe(true);
 expect(trainingConfig.safeParse({...config,mode:"native",engine:"3d",batch:1,learningRate:0.1}).success).toBe(false);
});

it("allows the automatic fixture without overbooking it",()=>{
 expect(trainingConfig.safeParse({...config,dataset:"",samples:96,testSamples:24,cycles:1}).success).toBe(true);
 expect(trainingConfig.safeParse({...config,dataset:"",samples:97,cycles:1}).success).toBe(false);
 expect(trainingConfig.safeParse({...config,dataset:"",samples:96,testSamples:25,cycles:1}).success).toBe(false);
});

it("continues a spent cycle cap in a new run with the same checkpoint",()=>{
 const previous={status:"failed",error:"Limite de ciclos atingido antes da meta",cycle:1,
  config:{...config,cycles:1},metrics:{checkpoint:"runs/old/model.safetensors",datasetRevision:"a".repeat(40),progress:{phase:"validation",offset:8}}};
 const cloned=continuationSnapshot(previous,2);
 expect(cloned).toMatchObject({config:{cycles:2},cycle:1,metrics:{...previous.metrics,progress:{phase:"train",offset:0}}});
 expect(previous.metrics.progress.offset).toBe(8);
 expect(continuationSnapshot(previous,1)).toBeNull();
 expect(continuationSnapshot({...previous,metrics:{...previous.metrics,testSimilarity:75}},2)).toBeNull();
 expect(continuationSnapshot({...previous,status:"running"},2)).toBeNull();
});
