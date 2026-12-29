import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const {chromium}=await import(process.env.ROFORGE_PLAYWRIGHT??'playwright');
const {outputFiles:[js]}=await build({stdin:{resolveDir:process.cwd(),contents:`
 import {playOriginalPetCall} from './src/lib/cat-cursor/voices';
 const pet=new URLSearchParams(location.search).get('pet');
 document.querySelector('button').onclick=async()=>{
  const ctx=new AudioContext();
  await ctx.resume();
  const source=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   const audio=this.buffer;
   (window.__sounds??=[]).push({duration:audio?.duration,rate:this.playbackRate.value,
    peak:audio?audio.getChannelData(0).reduce((p,v)=>Math.max(p,Math.abs(v)),0):0});
   return source.apply(this,args);
  };
  window.__played=await playOriginalPetCall(ctx,pet,{volume:.5,rng:()=>0});
 };
`},bundle:true,write:false});
const assets=[];
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/')return res.setHeader('content-type','text/html').end('<!doctype html><button>Chamar</button><script src="/bundle.js"></script>');
 if(path==='/bundle.js')return res.setHeader('content-type','text/javascript').end(js.text);
 if(/^\/pet-voices\/(cat|dog|pug|dachshund|hamster|rabbit)\.json$/.test(path)){
  assets.push(path);
  return res.setHeader('content-type','application/json').end(readFileSync('public'+path));
 }
 res.writeHead(404).end();
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({args:['--no-sandbox']});
try{
 for(const kind of ['orange','dog','pug','dachshund','hamster','rabbit']){
  const page=await browser.newPage({viewport:{width:390,height:760},isMobile:true,hasTouch:true});
  await page.goto(`http://127.0.0.1:${server.address().port}/?pet=${kind}`);
  const prior=assets.length;
  await page.getByRole('button',{name:'Chamar'}).tap();
  await page.waitForFunction(()=>window.__played===true);
  const sounds=await page.evaluate(()=>window.__sounds);
  assert(sounds[0].duration>.1&&sounds[0].duration<2&&sounds[0].peak>.04);
  assert(Math.abs(sounds[0].rate-(kind==='orange'?.88:1))<1e-6);
  assert.deepEqual(assets.slice(prior),[`/pet-voices/${kind==='orange'?'cat':kind}.json`]);
  await page.close();
  console.log(`PASS: ${kind} decoded and played its actual cue (${sounds[0].duration.toFixed(3)}s).`);
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
