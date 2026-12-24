import {describe,expect,it} from "vitest";
import {trainingConfig} from "./training-config";
const config={engine:"audio",dataset:"owner/pairs",output:"owner/adapters",samples:100,batch:10,cycles:null,learningRate:0.001,target:99.99};
describe("training configuration",()=>{
 it("accepts continuous runs",()=>expect(trainingConfig.safeParse(config).success).toBe(true));
 it("rejects unsafe repositories and invalid batches",()=>{
  expect(trainingConfig.safeParse({...config,dataset:"https://example.org"}).success).toBe(false);
  expect(trainingConfig.safeParse({...config,batch:101}).success).toBe(false);
  expect(trainingConfig.safeParse({...config,target:101}).success).toBe(false);
 });
});
