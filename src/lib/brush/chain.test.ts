import {test} from 'vitest';
import assert from 'node:assert/strict';
import {drawChain,layoutChain} from './chain';
const p=(x:number,y:number,pressure=.5)=>({x,y,pressure});

test('straight positions are spaced by arc length and existing links do not slide',()=>{
  const a=layoutChain([p(0,0),p(122,0)],16,0);
  const b=layoutChain([p(0,0),p(246,0)],16,0);
  const pitch=a.links[1].arc;
  assert.ok(a.links.length>4);
  assert.equal(a.links[0].x,0);
  a.links.forEach((l,i)=>{
    assert.ok(Math.abs(l.arc-i*pitch)<1e-8);
    assert.ok(Math.abs(l.x-i*pitch)<1e-8);
    assert.equal(l.y,0);assert.equal(l.angle,0);
    assert.equal(l.edge,i%2===1);
    assert.equal(l.x,b.links[i].x);
  });
});

test('curves follow the path tangent; reversed drag points links backward',()=>{
  const a=layoutChain([p(0,0),p(70,0),p(70,70)],10,0);
  assert.ok(a.links[0].angle===0);
  assert.ok(a.links.some(l=>l.angle>0&&l.angle<Math.PI/2));
  assert.ok(Math.abs(a.links.at(-1)!.angle-Math.PI/2)<1e-8);
  const b=layoutChain([p(160,0),p(0,0)],10,0);
  assert.ok(b.links.every(l=>l.angle===Math.PI));
  assert.ok(a.links.every(l=>l.x<=70&&l.y<=70));
});

test('all silhouettes have distinct scale profiles with genuinely open face-on links',()=>{
  const all=new Set<string>();
  for(let variant=0;variant<5;variant++){
    const a=layoutChain([p(0,0),p(200,0,1)],15,variant);
    const [f,e]=a.links;
    assert.ok(f.width>f.gauge*3);
    assert.ok(e.width<f.width*.4);
    assert.ok(a.links.at(-1)!.gauge>f.gauge);
    all.add([f.length,f.width,f.gauge].join(':'));
    assert.equal(a.variant,variant);
  }
  assert.equal(all.size,5);
});

test('tap, duplicate points, reversals and extreme paths are bounded',()=>{
  assert.equal(layoutChain([],16,0).links.length,0);
  assert.equal(layoutChain([p(7,9),p(7,9)],NaN,Infinity).links.length,1);
  assert.equal(layoutChain([p(0,0),p(1e9,0)],20,0).links.length,2048);
  assert.ok(layoutChain([p(0,0),p(36,0),p(0,0)],10,0).links.every(l=>Number.isFinite(l.angle)));
});

test('drawing emits five different vector silhouettes and clips weave patches',()=>{
  const signatures=new Set<string>();
  for(let variant=0;variant<5;variant++){
    const calls:string[]=[];
    const state={globalAlpha:1};
    const ctx=new Proxy(state,{
      get:(obj,key)=>key in obj?Reflect.get(obj,key):(...args:unknown[])=>{calls.push(String(key)+args.join(','));},
    }) as unknown as CanvasRenderingContext2D;
    drawChain(ctx,[p(0,0),p(145,0),p(145,80)],20,variant,'#9678db',.8);
    assert.equal(calls.filter(v=>v==='save').length,calls.filter(v=>v==='restore').length);
    assert.ok(calls.includes('clip'));assert.ok(calls.includes('stroke'));
    signatures.add(calls.slice(0,20).join(';'));
  }
  assert.equal(signatures.size,5);
});
