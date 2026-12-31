import {test} from "vitest";
import assert from "node:assert/strict";
import {FORGE_GLYPHS,FORGE_SYMBOL,FORGE_INTRO_MS,forgeBurnThreshold,forgeIntroPhase} from "./home-forge-mark";

test("the wordmark has seven positioned glyphs and a subtractive emblem",()=>{
 assert.equal(FORGE_GLYPHS.length,7);
 assert.ok(FORGE_GLYPHS.every((g,i)=>i===0||g.x>FORGE_GLYPHS[i-1].x));
 assert.ok(FORGE_SYMBOL.includes("M"));
 assert.ok(FORGE_INTRO_MS>0&&FORGE_INTRO_MS<4000);
});
test("heat advances from bottom to top deterministically and stays bounded",()=>{
 for(let x=0;x<770;x+=13){
  assert.equal(forgeBurnThreshold(x,42),forgeBurnThreshold(x,42));
  assert.ok(forgeBurnThreshold(x,100)<forgeBurnThreshold(x,0));
  for(let y=0;y<=112;y+=4){const t=forgeBurnThreshold(x,y);assert.ok(t>0&&t<1);}
 }
});
test("handoff and content are delayed and finish fully",()=>{
 assert.deepEqual(forgeIntroPhase(-1),{burn:0,handoff:0,content:0});
 assert.deepEqual(forgeIntroPhase(2),{burn:1,handoff:1,content:1});
 assert.equal(forgeIntroPhase(.5).handoff,0);
 let last=forgeIntroPhase(0);
 for(let i=1;i<=100;i++){const p=forgeIntroPhase(i/100);assert.ok(p.burn>=last.burn&&p.handoff>=last.handoff&&p.content>=last.content);last=p;}
});
