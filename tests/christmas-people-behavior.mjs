import assert from 'node:assert/strict';
import {PERSON_CAST,GUARD_CAST,EYE_HEIGHT,PEOPLE_PORTALS,createPeopleTraffic} from '../modules/themes/effects/christmasPeople.js';
import {getChristmasStageLayout} from '../modules/themes/effects/christmasStageLayout.js';
assert.equal(PERSON_CAST.find(c=>c.file==='gnomea_mv.png').scale,1,'Small elf never receives adult eye-line normalization');
for(const cast of PERSON_CAST.filter(c=>!c.guard&&c.file!=='gnomea_mv.png'))assert.ok(Math.abs(cast.scale*cast.eyeHeight-EYE_HEIGHT)<1e-9,'All eyes align regardless of hat or hairstyle');
assert.ok(PERSON_CAST.find(c=>c.file==='doctor-navy.webp').scale<PERSON_CAST[0].scale,'Doctors shrink relative to the hat-wearing reference');
let viewport=1300,seed=42;
const random=(min,max)=>min+(((seed=(seed*1664525+1013904223)>>>0)/4294967296))*(max-min);
const stage=()=>({...getChristmasStageLayout(viewport),width:viewport,scale:.65,hospitalVisible:true});
const actor={cast:PERSON_CAST[0],x:50,speed:30,direction:-1,rest:0,state:'walking',point:'left',stateTime:0};
const traffic=createPeopleTraffic([actor],{random,stage});
const w=actor.cast.width*.65*actor.cast.scale;
// A normal left exit continues at walking speed until the entire sprite has left.
while(actor.state==='walking'){
 const before=actor.x;traffic.update(actor,.05);
 assert.ok(Math.abs(actor.x-before)<=1.50001,'No fast pull toward the hospital');
 if(actor.state==='inside')assert.ok(actor.x+w<=0,'Never disappear while still visible at an edge');
}
actor.state='walking';actor.x=viewport+1;actor.point='principal';traffic.update(actor,.05);
assert.equal(actor.state,'inside','Already offscreen: disappear at that edge instead of teleporting to a door');
const seen=new Set(),origins=new Set(),destinations=new Set();let previous=actor.x,journey=null;
for(let n=0;n<50000;n++){
 const beforeState=actor.state,beforeDepth=actor.depth||0;previous=actor.x;traffic.update(actor,.05);
 if(actor.state!=='inside')seen.add(actor.point);
 if(actor.state==='inside')journey=null;
 else if(actor.destination){
  assert.notEqual(actor.origin,actor.destination,'Every trip has distinct origin and destination');
  const route=actor.origin+'>'+actor.destination;
  if(journey)assert.equal(route,journey,'Visible walkers keep their destination until the trip is complete');
  journey=route;origins.add(actor.origin);destinations.add(actor.destination);
  if(actor.cast.guard){
   assert.ok(['urgencias','principal'].includes(actor.origin),'Guards only emerge from hospital doors');
   assert.ok(['urgencias','principal'].includes(actor.destination),'Guards only leave through the other hospital door');
  }
 }
 if(beforeState==='walking'&&actor.state!=='inside')assert.ok(Math.abs(actor.x-previous)<=actor.speed*.05+.00001,'Normal routes never exceed walking speed');
 if(['entering','exiting'].includes(actor.state)){
  assert.ok(actor.shrink>=.8&&actor.shrink<=1);assert.ok(actor.opacity>=0&&actor.opacity<=1);
  assert.ok(actor.depth>=0&&actor.depth<=stage().sidewalkBack-stage().pedestrianBottom-6,'Door approaches stay within the sidewalk');
  if(beforeState===actor.state)assert.ok(Math.abs(actor.depth-beforeDepth)<=3,'Door approaches move continuously instead of jumping to the wall');
 }
}
assert.deepEqual([...seen].sort(),[...PEOPLE_PORTALS].sort(),'Use left, right and both hospital doors');
assert.equal(origins.size,4);assert.equal(destinations.size,4,'Completed routes use every destination');
assert.equal(GUARD_CAST.length,2);
for(const cast of GUARD_CAST)assert.equal(cast.frames.length,12,'Both guards have all four directional views');
for(const cast of GUARD_CAST)for(const origin of ['urgencias','principal']){
 const destination=origin==='urgencias'?'principal':'urgencias';
 const guard={cast,state:'inside',stateTime:0,wait:0,pendingSpawn:true,origin,destination,point:origin,x:0,speed:32,rest:0};
 const patrol=createPeopleTraffic([guard],{random,stage});
 const phases=new Set();
 for(let n=0;n<10000;n++){
  patrol.update(guard,.05);phases.add(guard.state);
  assert.equal(guard.origin,origin);assert.equal(guard.destination,destination);
  assert.ok(guard.x>=0&&guard.x+78*.65<=viewport,'Guard remains between the hospital doors');
  if(guard.state==='inside')break;
 }
 assert.deepEqual([...phases],['exiting','arriving','walking','entering','inside'],'Each guard completes a door-to-door patrol in both directions');
}
const flowing={...actor,state:'walking',stateTime:1,x:100,point:'right',speed:30,trafficBlocked:false};
const priority=createPeopleTraffic([flowing],{random,stage,traffic:{isPriorityActive:()=>true,move:(_,next)=>next}});
priority.update(flowing,1);assert.equal(flowing.x,130);assert.equal(flowing.stateTime,2,'Priority alone does not freeze an unrelated pedestrian');
console.log('OK: common eye line, modest doorway reduction, four routes, full offscreen exits and no edge-to-door pull.');
