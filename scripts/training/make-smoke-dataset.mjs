import {createHash} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import {join} from "node:path";

const output=process.argv[2];
if(!output)throw new Error("Informe um novo diretório de saída.");
await mkdir(join(output,"data"),{recursive:true});
const counts={train:96,validation:24,test:24};
const splits={};
let seed=0x47c910ad;
const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const rounded=n=>Math.round(n*1e6)/1e6;
for(const [split,rows] of Object.entries(counts)){
 const file=`data/${split}.jsonl`;
 const text=Array.from({length:rows},(_,i)=>{
  const prediction=Array.from({length:8},()=>rounded(next()*1.6-.8));
  const reference=prediction.map((p,j)=>rounded(p+(j%2===0?.012:-.012)+.025*prediction[(j+1)%8]));
  return JSON.stringify({sample_id:`roforge-smoke-v1-${split}-${i+1}`,family:`analytic-v1-${split}-${i+1}`,prediction,reference});
 }).join("\n")+"\n";
 await writeFile(join(output,file),text,{flag:"wx"});
 splits[split]={path:file,rows,bytes:Buffer.byteLength(text),sha256:createHash("sha256").update(text).digest("hex")};
}
const manifest={schema:"roforge-training-smoke-v1",purpose:"vector-infrastructure-smoke",source:"original-analytic-fixtures",license:"cc0-1.0",dimensions:8,splits};
await writeFile(join(output,"roforge-training.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
await writeFile(join(output,"README.md"),`---
license: cc0-1.0
configs:
- config_name: default
  data_files:
  - split: train
    path: data/train.jsonl
  - split: validation
    path: data/validation.jsonl
  - split: test
    path: data/test.jsonl
---

# Roforge training infrastructure smoke dataset

144 original analytic feature pairs with eight dimensions. The disjoint splits contain 96 training, 24 validation and 24 test rows, each with its own synthetic family. The target is an explicit correction of the input vectors. The files contain no audio, scores, recordings, assets, private data or external sources.

Only for testing the Roforge residual-vector training pipeline. This is not a native Audio or 3D generator dataset, a perceptual evaluation, or evidence that a model learned music or geometry. The checksummed manifest identifies the format and splits.
`,{flag:"wx"});
