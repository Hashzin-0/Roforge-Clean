import {describe,expect,it} from 'vitest';
import {notePetTrail,petTrailPoint,advancePetChase,smoothPetYaw,stoppedPetChase} from './travel';
import {movingPetPoseInterval} from './render-budget';

describe('natural pet pursuit',()=>{
 it('follows an L-shaped drag without inventing a diagonal or moving beyond the turn',()=>{
  const path:{x:number;y:number}[]=[];
  for(const p of [{x:0,y:0},{x:60,y:0},{x:60,y:10}])notePetTrail(path,p);
  expect(petTrailPoint(path,{x:60,y:10},25)).toEqual({x:45,y:0});
  expect(petTrailPoint(path,{x:60,y:10},8)).toEqual({x:60,y:2});
  notePetTrail(path,{x:54,y:0});
  const point=petTrailPoint(path,{x:54,y:0},28);
  expect(point.x).toBeLessThanOrEqual(60);
  expect(point.y).toBeLessThanOrEqual(10);
 });
 it('brakes before a U-turn and accelerates in the new direction without a lateral jump',()=>{
  const running={speed:470,heading:{x:1,y:0}};
  const straight=advancePetChase({x:100,y:0},{x:250,y:0},1/60,0,running);
  const reversal=advancePetChase({x:100,y:0},{x:0,y:0},1/60,0,running);
  expect(straight.point.x-100).toBeGreaterThan(6);
  expect(100-reversal.point.x).toBeLessThan(1);
  expect(reversal.point.y).toBe(0);
  expect(reversal.motion.speed).toBeLessThan(100);
  const further=advancePetChase(reversal.point,{x:0,y:0},1/60,0,reversal.motion);
  expect(reversal.point.x-further.point.x).toBeGreaterThan(100-reversal.point.x);
 });
 it('retains the paw reach and stops without overshooting',()=>{
  const to={x:180,y:0};let point={x:0,y:0},motion=stoppedPetChase;
  for(let i=0;i<200;i++){
   const next=advancePetChase(point,to,1/60,22,motion);
   point=next.point;motion=next.motion;
   expect(point.x).toBeLessThanOrEqual(158);
   if(next.arrived){expect(point.x).toBeCloseTo(158,0);expect(motion.speed).toBe(0);return;}
  }
  throw Error('did not reach the paw gesture point');
 });
 it('turns the visible pose through the short arc and caps rotations per display frame',()=>{
  const a=smoothPetYaw(Math.PI-.1,-Math.PI+.1,1/60);
  expect(a).toBeGreaterThan(Math.PI-.1);
  expect(a).toBeLessThan(Math.PI+.1);
  expect(smoothPetYaw(0,Math.PI,1/60)).toBeCloseTo(.2);
 });
 it('paints on aligned frame multiples without slowing viewport translation',()=>{
  expect(movingPetPoseInterval(4,1000/60)).toBeCloseTo(1000/60);
  expect(movingPetPoseInterval(9,1000/60)).toBeCloseTo(1000/30);
  expect(movingPetPoseInterval(40,1000/60)).toBeCloseTo(1000/12);
  expect(movingPetPoseInterval(4,1000/90)).toBeCloseTo(1000/90);
 });
});
