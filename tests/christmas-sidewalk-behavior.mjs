import assert from 'node:assert/strict';
import {createSidewalkTraffic,GUIDE_GAP} from '../modules/themes/effects/christmasSidewalkTraffic.js';
const actor=(x,direction=1)=>({x,direction,cast:{width:78,scale:1,animal:false},state:'walking',opacity:1});
const a=actor(0),b=actor(90,-1),traffic=createSidewalkTraffic();
traffic.attach([a,b],()=>({scale:.65,pedestrianBottom:38}));
// Parked vehicles close both guides; lane changes cannot bypass their occupied bay.
traffic.setVehicle('car',{left:70,right:130});
for(let i=0;i<100;i++){traffic.beginFrame(.05);a.x=traffic.move(a,a.x+1.6,.05);}
assert.ok(a.x+78*.65/2+78*.65*.27+5<=70.01);assert.equal(a.trafficBlocked,true);const stopped=a.x;
traffic.setVehicle('car',null);traffic.beginFrame(.05);a.x=traffic.move(a,a.x+1.6,.05);assert.ok(a.x>stopped,'Resume as soon as vehicle returns to street');
// Two opposing walkers on the same guide reserve the other guide, move vertically, then pass.
a.x=0;b.x=100;a.guide=b.guide=0;a.guideOffset=b.guideOffset=0;a.guideCooldown=b.guideCooldown=0;
let changed=false,passed=false;
for(let i=0;i<200;i++){
 traffic.beginFrame(.05);a.x=traffic.move(a,a.x+1.6,.05);b.x=traffic.move(b,b.x-1.6,.05);
 changed ||= a.guide!==b.guide;
 if(Math.abs(a.guideOffset-b.guideOffset)<GUIDE_GAP-1)assert.ok(Math.abs(a.x-b.x)>30,'Never occupy overlapping bodies in one guide');
 if(a.x>b.x+40){passed=true;break;}
}
assert.ok(changed&&passed,'Both walkers pass without deadlock');
// A busy alternative guide means wait, rather than a jump or overlap.
a.x=0;b.x=32;a.guide=0;a.guideOffset=0;b.guide=0;b.guideOffset=0;a.guideCooldown=0;
traffic.setGuests('interns',[{x:25.35+30,lane:1,halfWidth:12,ground:60}]);traffic.beginFrame(.05);
assert.equal(traffic.move(a,1.6,.05),0);assert.equal(a.guide,0);
traffic.setGuests('interns',[]);traffic.beginFrame(.05);assert.equal(traffic.move(a,1.6,.05),0);assert.equal(a.guide,1);
assert.equal(a.guideOffset,0,'Lane change is reserved before vertical travel');traffic.beginFrame(.05);assert.ok(a.guideOffset>0&&a.guideOffset<GUIDE_GAP,'Guide transitions are smooth');
// New bay reservations let a pedestrian already inside leave instead of trapping them.
a.x=80;b.state='inside';traffic.setVehicle('car',{left:70,right:130});traffic.beginFrame(.05);const escape=traffic.move(a,a.x+1.6,.05);assert.notEqual(escape,a.x);
traffic.setVehicle('car',null);a.x=0;a.guide=0;a.guideOffset=0;
assert.equal(traffic.canGuestsMove([{x:25.35,ground:44}]),false);a.guide=1;a.guideOffset=GUIDE_GAP;
assert.equal(traffic.canGuestsMove([{x:25.35,ground:44}]),true,'Interns can pass a pedestrian in the second guide');
const animal={x:0,direction:1,cast:{width:96,scale:.9,animal:true},node:{hidden:false}};
traffic.attach([a,b,animal],()=>({scale:.65,pedestrianBottom:38}));
traffic.setVehicle('car',{left:100,right:150});
for(let i=0;i<100;i++){traffic.beginFrame(.05);animal.x=traffic.move(animal,animal.x+2,.05);}
assert.equal(animal.trafficBlocked,true,'Animals stop before a reserved vehicle footprint');
const animalStop=animal.x;traffic.setVehicle('car',null);traffic.beginFrame(.05);animal.x=traffic.move(animal,animal.x+2,.05);assert.ok(animal.x>animalStop);
traffic.setRightOfWay('ambulance');traffic.beginFrame(.05);assert.equal(traffic.move(animal,animal.x+2,.05),animal.x+2,'Distant vehicle maneuvers do not stop animals');
traffic.setRightOfWay('interns');traffic.beginFrame(.05);
assert.equal(traffic.move(a,a.x+2,.05),a.x+2,'Unrelated pedestrians keep walking');
assert.equal(traffic.move(animal,animal.x+2,.05),animal.x+2,'Unrelated animals keep walking');
assert.equal(traffic.canSpawn(a,a.x),true);assert.equal(traffic.canGuestsMove([{x:a.x+25.35,ground:44}]),true,'Intern clock never waits on lower-priority actors');
assert.equal(traffic.getStatus().priority,true);
traffic.attach([a,b,animal],()=>({scale:.65,pedestrianBottom:38,sidewalkBack:84}));b.state='inside';
traffic.setGuests('interns',[{x:120,ground:44,reserve:{left:90,right:150,bottom:39,top:49}}]);
assert.equal(traffic.canSpawn(a,120-25.35,84),false,'A clear doorway must not spawn a pedestrian through a reserved walking lane');
a.x=0;a.guide=0;a.guideOffset=0;a.guideCooldown=0;let yielded=false;
for(let i=0;i<200;i++){traffic.beginFrame(.05);a.x=traffic.move(a,a.x+2,.05);yielded ||= a.guide===1;if(a.x>180)break;}
assert.ok(yielded&&a.x>180,'Pedestrians bypass the occupied intern lane using the other guide');
animal.x=0;animal.yieldOffset=animal.yieldTarget=0;let animalYielded=false;
for(let i=0;i<200;i++){traffic.beginFrame(.05);animal.x=traffic.move(animal,animal.x+2,.05);animalYielded ||= animal.yieldOffset>0;if(animal.x>180)break;}
assert.ok(animalYielded&&animal.x>180,'Animals step aside locally and continue past the procession');
traffic.setGuests('interns',[]);
traffic.setRightOfWay(null);traffic.beginFrame(.05);assert.equal(animal.trafficBlocked,false);assert.equal(traffic.isAnimalPaused(),false);
animal.x=85;traffic.setVehicle('car',{left:70,right:140});traffic.setRightOfWay('pickup');
assert.equal(traffic.isAnimalPaused(animal),false,'An animal already in a newly reserved bay can clear it');
for(let i=0;i<100&&!traffic.isAnimalPaused(animal);i++){traffic.beginFrame(.05);animal.x=traffic.move(animal,animal.x+2,.05);}
assert.equal(traffic.isAnimalPaused(animal),false,'An evacuated animal can keep walking away from the bay');
const evacuated=animal.x;assert.equal(traffic.move(animal,animal.x+2,.05),evacuated+2);
animal.direction=-1;animal.x=140;traffic.beginFrame(.05);
assert.equal(traffic.isAnimalPaused(animal),true,'An animal approaching the occupied bay sits locally');
assert.equal(traffic.move(animal,animal.x-2,.05),animal.x);
traffic.setVehicle('car',null);traffic.setRightOfWay(null);traffic.beginFrame(.05);assert.notEqual(traffic.move(animal,animal.x+2,.05),evacuated,'Cleared traffic releases the animal');
traffic.dispose();assert.equal(traffic.getStatus().vehicles,0);assert.equal(traffic.getStatus().rightOfWay,null);
console.log('OK: parked bay blocking and release, smooth reserved guide changes, opposing walkers pass, occupied second guide waits, bay evacuation and intern priority.');
