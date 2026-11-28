import assert from 'node:assert/strict';
import {createSidewalkTraffic} from '../modules/themes/effects/christmasSidewalkTraffic.js';
import {createSnowMountains} from '../modules/themes/effects/snowMountains.js';
import {createChristmasVillage} from '../modules/themes/effects/christmasVillage.js';
import {getChristmasStageLayout,getVehicleParkingPose,getVehicleStreetBounds,VEHICLE_STREET_SCALE,VEHICLE_PARKED_SCALE} from '../modules/themes/effects/christmasStageLayout.js';
for(const viewport of [768,1920,3840]){
  const geometry=getChristmasStageLayout(viewport);
  assert.equal(geometry.hospitalWidth,Math.min(720,viewport*.48,viewport*.52-108)*1.25,'Hospital is 25 percent larger at each viewport');
  assert.ok(geometry.parkingBottom>=geometry.roadHeight+10,'Parked wheels clear the entire curb and snow lip');
  let previous=VEHICLE_STREET_SCALE;
  for(const elapsed of [0,2300,2350,2450,2600,2800,3000]){
    const pose=getVehicleParkingPose(elapsed,null,geometry);
    assert.ok(pose.scale<=previous&&pose.scale>=VEHICLE_PARKED_SCALE,'Parking scale decreases continuously to the larger parked size');
    previous=pose.scale;
  }
  const parked=getVehicleParkingPose(3000,null,geometry);
  assert.equal(parked.scale,1.1);
  assert.equal(geometry.vehicleBottom+parked.lift,geometry.parkingBottom,'Parking lift puts wheels fully on the pavement');
  for(const size of [50,108,132]){
    const bounds=getVehicleStreetBounds(viewport,size),overhang=size*(VEHICLE_STREET_SCALE-1)/2;
    assert.ok(bounds.left+size+overhang<=.00001,'An enlarged vehicle starts fully outside the left edge');
    assert.ok(bounds.right-overhang>=viewport-.00001,'An enlarged vehicle starts fully outside the right edge');
  }
}
let width=1363,tableBottom=400,id=0;
// Isolate manual vehicle scenarios from ambient events, then enable them below.
let suppressRandomDeliveries=true;
globalThis.matchMedia=()=>({matches:suppressRandomDeliveries});
const intervals=new Map(),events={},documentEvents={},frames=new Map();let now=0;
globalThis.performance={now:()=>now};
globalThis.requestAnimationFrame=fn=>{frames.set(++id,fn);return id;};
globalThis.cancelAnimationFrame=id=>frames.delete(id);
function tick(time){now=time;const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(time));const sprites=app.children[0]?.children;if(sprites?.length>=4)assert.ok(sprites[1].hidden||sprites[3].hidden,'Vehicles never render together on the shared route');}
globalThis.innerWidth=width;
globalThis.window={setInterval(fn){intervals.set(++id,fn);return id;},addEventListener(k,fn){events[k]=fn;},removeEventListener(k){delete events[k];}};
globalThis.clearInterval=id=>intervals.delete(id);
function element(){const node={style:{},children:[],attributes:{},hidden:false,
  addEventListener(k,fn){(this.events??={})[k]=fn;},removeEventListener(k){delete this.events[k];},setAttribute(k,v){this.attributes[k]=v;},cloneNode(){return element();},
  append(...nodes){this.children.push(...nodes);nodes.forEach(child=>child.parentElement=this);},
  remove(){this.parentElement.children=this.parentElement.children.filter(child=>child!==this);},
  getClientRects(){return this.hidden?[]:[1];},getBoundingClientRect:()=>({width,height:270,top:530,bottom:800,left:0,right:width})};
  node.classList={add(name){node.className=(node.className||'')+' '+name;},contains:()=>true};return node;}
const app=element(),host=element();
const header={getClientRects:()=>[1],getBoundingClientRect:()=>({bottom:80})};
const table={getClientRects:()=>[1],getBoundingClientRect:()=>({bottom:tableBottom})};
app.querySelector=()=>header;app.querySelectorAll=()=>[];
globalThis.document={createElement:element,createElementNS:element,getElementById:()=>table,addEventListener(k,fn){documentEvents[k]=fn;},removeEventListener(k){delete documentEvents[k];}};
const mountains=createSnowMountains(host),wrapper=host.children[0];
assert.equal(wrapper.children[0].children.length,3,'All three snow layers are behind the village');
assert.equal(wrapper.children[1],mountains.villageHost);
assert.equal(wrapper.children.length,2,'No snow band overlays the hospital or road');
assert.equal(wrapper.children[0].attributes.viewBox,'0 0 1200 240','All snow bands use the full landscape height');
const nearestPath=wrapper.children[0].children[2].attributes.d;
const nearestHeights=[...nearestPath.matchAll(/[ML][\d.]+ ([\d.]+)/g)].slice(0,101).map(match=>Number(match[1]));
assert.ok(Math.max(...nearestHeights)-Math.min(...nearestHeights)>50,'The nearest snow band has a full undulation rather than a thin line');
const traffic=createSidewalkTraffic(),reservedFootprints=new Map(),setVehicle=traffic.setVehicle;
traffic.setVehicle=(id,box)=>{if(box)reservedFootprints.set(id,box);else reservedFootprints.delete(id);setVehicle(id,box);};
let internReservations=[],jimnyReservations=[];const setGuests=traffic.setGuests;
traffic.setGuests=(id,list)=>{if(id==='interns')internReservations=list||[];if(id==='jimny-visit')jimnyReservations=list||[];setGuests(id,list);};
const sounds=[];const village=createChristmasVillage(mountains.villageHost,app,{traffic,audio:{play(kind){sounds.push(kind);return {stop(){}};}}}),[hospital,road,sidewalk,...houses]=mountains.villageHost.children;
assert.ok(hospital.src.endsWith('/hospital-delicias-building-only-v1.png'));
assert.ok(sidewalk.style.backgroundImage.includes('sidewalk-relief-yellow-v4.png'));
const [blueCurb,ramp]=sidewalk.children;
assert.ok(blueCurb.style.backgroundImage.includes('sidewalk-relief-blue-v4.png'));
assert.ok(ramp.style.backgroundImage.includes('sidewalk-relief-ramp-v4.png'));
assert.equal(parseFloat(wrapper.children[0].style.bottom),44,'Snow bands start at the street line');
assert.equal(parseFloat(hospital.style.bottom),getChristmasStageLayout(width).hospitalBottom,'Facade meets the back of the wider sidewalk');assert.equal(road.className,'christmas-village-road');assert.equal(parseFloat(road.style.width),width);assert.equal(parseFloat(road.style.height),48,'Street snow overlaps the sidewalk by four pixels');assert.ok(road.style.backgroundImage.includes('snowy-road.webp'));
assert.equal(village.getStatus().snowPlane,'in-front-of-snow');
assert.equal(village.getStatus().buildings,1);assert.equal(houses.length,0,'Houses are absent from the DOM');assert.equal(village.getStatus().houses,'hidden');
function checkLayout(){
  assert.equal(parseFloat(sidewalk.style.width),width,'Sidewalk spans the entire viewport');
  const stage=getChristmasStageLayout(width);
  assert.equal(parseFloat(sidewalk.style.bottom)+stage.roadSnowOverlap,parseFloat(road.style.height),'Street snow overlaps the curb');
  assert.equal(parseFloat(sidewalk.style.height),40,'Sidewalk uses the requested 40-pixel depth');
  assert.equal(parseFloat(ramp.style.left),0,'Borderless ramp extends from the left edge');
  assert.equal(parseFloat(blueCurb.style.width),parseFloat(sidewalk.style.height)*2,'Blue zone uses two whole tiles');
  assert.ok(Math.abs(stage.hospitalBottom+stage.hospitalWidth*24/720-stage.sidewalkBack)<.001,'Hospital architecture touches the rear pavement edge');
  for(const ground of [stage.pedestrianBottom+6,stage.pedestrianBottom+6+16]){
    assert.ok(ground>stage.roadHeight+stage.roadSnowOverlap+4,'Walking guides clear the snow at the curb');
    assert.ok(ground<stage.sidewalkBack-12,'Both guides stay clear of the facade');
  }
  const scale=parseFloat(hospital.style.width)/720,left=parseFloat(hospital.style.left);
  const rampEnd=left+268*scale;
  assert.ok(Math.abs(parseFloat(ramp.style.width)-rampEnd)<.01,'Ramp ends at the right purple pillar of urgencias');
  assert.ok(parseFloat(blueCurb.style.left)>=rampEnd,'Colored curb stays to the right of the ramp');
  assert.ok(Math.abs((parseFloat(blueCurb.style.left)-rampEnd)/40-Math.round((parseFloat(blueCurb.style.left)-rampEnd)/40))<.001,'Blue curb follows the same square tile grid');
  assert.equal(village.getStatus().visible,true);
  assert.ok(parseFloat(hospital.style.left)>=0);
  assert.ok(Math.abs(parseFloat(hospital.style.left)+parseFloat(hospital.style.width)/2-width/2)<.01,'Hospital is exactly centered');
  assert.ok(stage.treeRight+19.9<=parseFloat(hospital.style.left),'Tree remains clear of the enlarged hospital');
  assert.ok(800-parseFloat(hospital.style.bottom)-parseFloat(hospital.style.width)/(720/115)>=tableBottom+14-.01);
}
checkLayout();
for(width of [768,1000,1920,2560]){innerWidth=width;events.resize();checkLayout();}
width=1363;innerWidth=width;events.resize();
const stableWidth=hospital.style.width;
tableBottom=600;events.resize();checkLayout();assert.equal(hospital.style.width,stableWidth,'Census growth never shrinks the hospital');
tableBottom=720;events.resize();assert.equal(village.getStatus().visible,false,'Hide instead of shrinking when the fixed hospital no longer fits');
tableBottom=750;events.resize();assert.equal(mountains.villageHost.hidden,false,'Keep the static hospital, road and sidewalk when patients fill the screen');
assert.equal(app.children[0].hidden,true,'Hide all vehicle controls and visitors when patients cover the scenery');
tableBottom=400;events.resize();checkLayout();
width=500;innerWidth=width;events.resize();assert.equal(mountains.villageHost.hidden,false);assert.equal(village.getStatus().visible,false);
width=1363;innerWidth=width;events.resize();checkLayout();
const controls=app.children[0],[trigger,ambulance]=controls.children;
// Hitbox follows only the ambulance door, never the facade or pavement.
const doorLeft=parseFloat(trigger.style.left)-parseFloat(hospital.style.left);
const hospitalWidth=parseFloat(hospital.style.width),hospitalHeight=hospitalWidth/(720/115);
assert.ok(Math.abs(doorLeft/hospitalWidth-97/720)<.00001);
assert.ok(Math.abs(parseFloat(trigger.style.width)/hospitalWidth-37/720)<.00001);
assert.ok(Math.abs(parseFloat(trigger.style.height)/hospitalHeight-30/115)<.00001);
assert.ok(Math.abs((parseFloat(trigger.style.bottom)-parseFloat(hospital.style.bottom))/hospitalHeight-26/115)<.00001);
assert.equal(hospital.events?.click,undefined,'Facade has no click handler');
assert.equal(village.getStatus().ambulanceArrivalMs,3000);
assert.equal(village.getStatus().ambulanceStopMs,3000);
assert.equal(village.getStatus().ambulanceExitMs,3000);
for(const direction of [.1,.9]){
 Math.random=()=>direction;now=0;trigger.events.click();trigger.events.click();
 assert.equal(frames.size,1,'Repeated clicks cannot duplicate the ambulance');
 tick(0);assert.equal(village.getStatus().ambulance,'arriving');
 assert.equal(ambulance.style.backgroundPosition.split(' ')[1],(direction<.5?0:-parseFloat(ambulance.style.height))+'px');
tick(2300);assert.equal(ambulance.style.transform,'translateY(-0px) scale(1.25)','Lateral arrival uses the larger foreground scale');
tick(2700);assert.equal(ambulance.style.backgroundPosition.split(' ')[1],(-2*parseFloat(ambulance.style.height))+'px','Only frontal view reverses toward the curb');assert.ok(/scale\(1\.1/.test(ambulance.style.transform),'Ambulance shrinks only slightly toward the sidewalk before parking');
tick(3000);assert.equal(traffic.getStatus().vehicles,1,'Parked ambulance reserves sidewalk');assert.equal(ambulance.style.transform,'translateY(-50px) scale(1.1)');assert.equal(village.getStatus().ambulance,'parked');assert.equal(parseFloat(ambulance.style.bottom),4,'Ambulance drives below the pedestrian curb');
 const parkedX=ambulance.style.left;
 assert.ok(Math.abs(parseFloat(parkedX)+parseFloat(ambulance.style.width)/2-(parseFloat(hospital.style.left)+parseFloat(hospital.style.width)*.16))<.01,'Ambulance centers on expanded bay');
 tick(5999);assert.equal(village.getStatus().ambulance,'parked');assert.equal(ambulance.style.left,parkedX,'Stopped for exactly three seconds');
 tick(6000);assert.equal(village.getStatus().ambulance,'leaving');assert.equal(ambulance.style.backgroundPosition.split(' ')[1],(-2*parseFloat(ambulance.style.height))+'px','Stay frontal while pulling out');assert.equal(ambulance.style.left,parkedX);
tick(6650);assert.equal(traffic.getStatus().vehicles,0,'Clear sidewalk when frontal pullout ends');assert.equal(ambulance.style.transform,'translateY(-0px) scale(1.25)','Departure restores the larger foreground scale');
 tick(9000);assert.equal(village.getStatus().ambulance,'idle');assert.equal(ambulance.hidden,true);assert.equal(trigger.disabled,false);assert.equal(frames.size,0);
}
const [,,pickupTrigger,pickupSprite,driverSprite,jimnySpider,jimnyDoctor,mainDoor]=controls.children;
const internNodes=controls.children.slice(8,13);
assert.equal(internNodes.length,5,'Five intern slots after the vehicle and visitor controls');
assert.ok(parseFloat(pickupTrigger.style.left)>parseFloat(trigger.style.left)+parseFloat(trigger.style.width));
const order=['ram-2500','silverado','civic','jimny'],sequence=[],heights={},driverStates=new Set();
function checkDriverBesideRam(rowTop){
  const parkedWidth=parseFloat(pickupSprite.style.width);
  const parkedRight=parseFloat(pickupSprite.style.left)+parkedWidth*(1+VEHICLE_PARKED_SCALE)/2;
  const gap=parseFloat(driverSprite.style.left)-parkedRight;
  assert.ok(Math.abs(gap-4)<.001,'Driver clears the scaled parked sprite by four pixels');
  const factor=Number.parseFloat(driverSprite.style.backgroundSize.split(' ')[1])/1774;
  const frameTop=-parseFloat(driverSprite.style.backgroundPosition.split(' ')[1])/factor;
  assert.ok(Math.abs(frameTop-rowTop)<.001,'Driver uses the lateral atlas row');
}
let next=0,clock=30000;
for(let i=0;i<12;i++){
 now=clock;const start=now;pickupTrigger.events.click();pickupTrigger.events.click();
 const model=village.getStatus().pickupModel,arrival=village.getStatus().pickupArrivalMs;
 let spiderDoorX;
 if(model==='jimny'){
   tick(start);
   spiderDoorX=jimnyReservations[0].x;
   const {hospitalLeft,hospitalWidth,sidewalkBack}=getChristmasStageLayout(width);
   assert.equal(spiderDoorX,hospitalLeft+hospitalWidth*224/720,'Spider emerges at the urgent-care door');
   assert.ok(Math.abs(parseFloat(jimnySpider.style.bottom)-sidewalkBack)<1,'Spider starts at the back edge of the sidewalk');
   assert.equal(jimnyDoctor.hidden,true,'Doctor stays inside during the arrival');
 }
 tick(start+1500);const sideHeight=parseFloat(pickupSprite.style.height);
 const expectedBaseHeight=229*Math.min(108,getChristmasStageLayout(width).hospitalWidth*115/720*.95)/362;
 const modelHeight={'ram-2500':1,silverado:1,civic:.70,jimny:.86}[model];
 assert.ok(Math.abs(sideHeight-expectedBaseHeight*modelHeight*1.1)<.001,'Civil vehicles use the approved 110 percent base size');
 assert.equal(pickupSprite.style.transform,'translateY(-0px) scale(1.25)','Every civil model uses the larger street scale');
 assert.equal(model,order[next++%4]);sequence.push(model);
 const stop=village.getStatus().pickupStopMs,startMs=village.getStatus().pickupStartMs,end=start+arrival+stop+startMs+3002;
 tick(start+arrival-300);assert.ok(pickupSprite.style.backgroundPosition.split(' ')[1].startsWith('-'),'Parking uses a frontal atlas frame');const parkingCenter=parseFloat(pickupSprite.style.left)+parseFloat(pickupSprite.style.width)/2;
 tick(start+arrival);assert.ok(Math.abs(parseFloat(pickupSprite.style.left)+parseFloat(pickupSprite.style.width)/2-parkingCenter)<.001,'Frontal parking has no lateral travel');assert.equal(pickupSprite.style.transform,'translateY(-50px) scale(1.1)','Every model parks fully above the street edge at the larger parked size');assert.equal(parseFloat(pickupSprite.style.bottom),4,'All civilian vehicles share the street plane');heights[model]=parseFloat(pickupSprite.style.height);assert.ok(Math.abs(heights[model]-sideHeight)<.001);
 const footprint=reservedFootprints.get('pickup');assert.ok(Math.abs(footprint.right-footprint.left-parseFloat(pickupSprite.style.width)*VEHICLE_PARKED_SCALE)<.001,'Pedestrians reserve the full enlarged parked width');
 if(model==='jimny'){
   assert.equal(village.getStatus().jimnyVisit,'getting-out');
   assert.equal(jimnyDoctor.hidden,false);
   assert.ok(parseFloat(jimnyDoctor.style.left)>footprint.right,'Doctor alights alongside the parked Jimny');
   const {parkingBottom,pedestrianBottom}=getChristmasStageLayout(width);
   assert.ok(Math.abs(parseFloat(jimnyDoctor.style.bottom)-(parkingBottom+4))<1,'Doctor alights onto the parking plane');
   assert.ok(Math.abs(parseFloat(jimnySpider.style.bottom)-(pedestrianBottom+22))<1,'Spider waits on the sidewalk');
   assert.ok(jimnyReservations[0].x<spiderDoorX,'Spider crawls from the door toward the parking bay');
   if(i===3){
     for(width of [768,3840,1363]){
       innerWidth=width;events.resize();
       assert.ok(parseFloat(jimnyDoctor.style.left)>reservedFootprints.get('pickup').right);
     }
   }
   const phases=new Set(),beforeVisit=sounds.length;
   for(let t=start+arrival+50;t<start+arrival+stop;t+=50){
     tick(t);const phase=village.getStatus().jimnyVisit;
     phases.add(phase);
     assert.equal(jimnyDoctor.hidden,false);
     assert.ok(Number.isFinite(parseFloat(jimnyDoctor.style.bottom)),'Every doctor pose stays on the sidewalk');
     assert.equal(jimnySpider.hidden,['holding','returning','getting-in'].includes(phase),'Standalone spider vanishes when picked up');
   }
   assert.deepEqual([...phases],['getting-out','walking-to-spider','reaching','collecting','holding','returning','getting-in']);
   assert.equal(sounds.length,beforeVisit,'Jimny waits to start until the doctor is back inside');
 }else{
   assert.equal(jimnyDoctor.hidden,true);assert.equal(jimnySpider.hidden,true);
 }
 if(model==='ram-2500'){
   assert.ok(stop>8000,'RAM waits for the whole walk, greeting and return');
   assert.equal(driverSprite.hidden,false);
   checkDriverBesideRam(623);
   if(i===0){
     for(width of [768,3840,1363]){innerWidth=width;events.resize();checkDriverBesideRam(623);}
   }
   trigger.events.click();trigger.events.click();assert.equal(village.getStatus().ambulance,'queued');
   let lastState='';let outX,doorX;
   for(let t=start+arrival+50;t<start+arrival+stop;t+=100){
     tick(t);const state=village.getStatus().ramDriver;driverStates.add(state);
     if(state==='getting-in')checkDriverBesideRam(328);
     if(state==='walking-to-door')outX=parseFloat(driverSprite.style.left);
     if(state==='waving'){assert.equal(parseFloat(driverSprite.style.bottom),getChristmasStageLayout(width).hospitalBottom+4,'RAM driver reaches the widened pedestrian plane');doorX=parseFloat(driverSprite.style.left);assert.ok(doorX>parseFloat(pickupSprite.style.left)+parseFloat(pickupSprite.style.width)/2);}
     if(state==='returning'&&lastState==='waving')assert.ok(parseFloat(driverSprite.style.left)<=doorX+.1);
     lastState=state;assert.equal(ambulance.hidden,true,'Ambulance stays offscreen throughout the visit');
   }
   assert.ok(outX>parseFloat(pickupSprite.style.left));
 }else assert.equal(driverSprite.hidden,true,'Driver belongs only to RAM');
 tick(start+arrival+stop+1);assert.equal(village.getStatus().pickup,'starting');
 assert.equal(jimnyDoctor.hidden,true);assert.equal(jimnySpider.hidden,true);assert.equal(jimnyReservations.length,0);
 const parkedLeft=pickupSprite.style.left;
 if(model==='silverado'){
   assert.equal(sounds.at(-1),'silveradoStart');
   tick(start+arrival+stop+15000);
   assert.equal(sounds.at(-1),'silveradoStart','All three attempts play before ignition');
   tick(start+arrival+stop+15001);
   assert.equal(sounds.at(-1),'vehicleStart','Silverado plays a separate ignition after the three attempts');
   assert.equal(village.getStatus().pickup,'starting');
   assert.equal(pickupSprite.style.left,parkedLeft);
 }
 tick(start+arrival+stop+startMs);assert.equal(village.getStatus().pickup,'starting');assert.equal(pickupSprite.style.left,parkedLeft,'Stay still until starter finishes');
 tick(start+arrival+stop+startMs+2);assert.equal(village.getStatus().pickup,'leaving');assert.equal(driverSprite.hidden,true,'Driver back inside before vehicle moves');
 tick(start+arrival+stop+startMs+652);assert.equal(pickupSprite.style.transform,'translateY(-0px) scale(1.25)');
 tick(end+1);assert.equal(village.getStatus().pickup,'idle');assert.equal(pickupSprite.hidden,true);assert.equal(driverSprite.hidden,true);
 if(model==='ram-2500'){assert.equal(village.getStatus().ambulance,'arriving');tick(end+9002);assert.equal(village.getStatus().ambulance,'idle');clock=end+10000;}
 else clock=end+1000;
 assert.equal(frames.size,0);
}
assert.ok(heights.civic<heights.jimny&&heights.jimny<heights.silverado&&heights.jimny<heights['ram-2500']);
for(let i=0;i<sequence.length;i+=4)assert.equal(new Set(sequence.slice(i,i+4)).size,4);
for(const state of ['getting-out','walking-to-door','waving','returning','getting-in'])assert.ok(driverStates.has(state),'Exercise '+state);
assert.equal(sounds.filter(k=>k==='ramArrival').length,3);assert.equal(sounds.filter(k=>k==='ramExit').length,3);
assert.equal(sounds.filter(k=>k==='silveradoArrival').length,3,'Silverado uses the old-car arrival');
assert.equal(sounds.filter(k=>k==='compactExit').length,6,'Civic and Jimny accelerate on exit');
assert.equal(sounds.filter(k=>k==='silveradoStart').length,3);assert.equal(sounds.filter(k=>k==='civicStart').length,3);assert.equal(sounds.filter(k=>k==='vehicleStart').length,9);assert.equal(sounds.filter(k=>k==='jimnyDrive').length,0,'Jimny music is removed');
// Main door: one shuffled group, delayed single-file departures, same route on return.
assert.ok(parseFloat(mainDoor.style.left)>parseFloat(pickupTrigger.style.left));
// This stationary pedestrian used to deadlock the middle of the single-file route.
const blockingPedestrian={x:parseFloat(hospital.style.left)+parseFloat(hospital.style.width)*310/720-25.35,
  cast:{width:78,scale:1,animal:false},state:'walking',opacity:1,guide:0,guideOffset:0,node:{hidden:false}};
traffic.attach([blockingPedestrian],()=>({...getChristmasStageLayout(width),scale:.65,visible:true}));
now=clock;const internStart=clock;mainDoor.events.click();mainDoor.events.click();
assert.equal(village.getStatus().internCount,5);assert.equal(mainDoor.disabled,true);
assert.equal(traffic.getStatus().rightOfWay,'interns');assert.equal(traffic.move(blockingPedestrian,blockingPedestrian.x+2,.05),blockingPedestrian.x+2,'Pedestrians outside the moving reservation stay active');
const identities=village.getStatus().internMembers.map(m=>m.identity);assert.equal(new Set(identities).size,5,'No duplicate intern appearance within one group');
trigger.events.click();assert.equal(village.getStatus().ambulance,'queued','Vehicles wait for the crossing group');
const exits=new Map(),returns=new Set(),internPhases=new Set();let groupEnd=clock,returnCornerChecked=false;
for(let t=clock+50;t<internStart+60000;t+=50){
 tick(t);const state=village.getStatus();groupEnd=t;
 if(state.internGroup==='idle')break;
 assert.equal(ambulance.hidden,true,'No moving vehicle intersects the pedestrian crossing');
 state.internMembers.forEach((member,index)=>{
  internPhases.add(member.phase);
  if(member.phase==='exiting'&&!exits.has(index))exits.set(index,t);
  if(member.phase==='returning-crossing')returns.add(member.identity);
  if(member.phase==='crossing'||member.phase==='returning-crossing'){
   const expected=parseFloat(hospital.style.left)+parseFloat(hospital.style.width)*224/720;
   assert.ok(Math.abs(member.x-expected)<.01,'Cross only at urgent-care doorway');assert.equal(member.row,member.phase==='crossing'?0:3);
  }
  if(member.phase==='walking-left'&&member.row===1)assert.ok(member.x<=parseFloat(mainDoor.style.left)+parseFloat(mainDoor.style.width));
  if(member.phase==='walking-right'&&member.row===3){
   const reservation=internReservations.find(item=>item.identity===member.identity);
   assert.ok(reservation.reserve.top>=parseFloat(mainDoor.style.bottom)+5-.01,'Return corner reserves the door endpoint even when the forecast has already gone inside');returnCornerChecked=true;
  }
 });
}
assert.equal(village.getStatus().internGroup,'idle');assert.equal(exits.size,5);assert.equal(returns.size,5,'Every departing intern comes back');
assert.equal(returnCornerChecked,true);
for(let i=1;i<5;i++)assert.ok(Math.abs(exits.get(i)-exits.get(i-1)-1500)<=50,'Interns leave one by one at fixed spacing');
for(const phase of ['exiting','walking-left','crossing','away','returning-crossing','walking-right','entering','inside'])assert.ok(internPhases.has(phase),'Exercise intern phase '+phase);
assert.ok(internNodes.every(n=>n.hidden));assert.equal(mainDoor.disabled,false);
assert.equal(village.getStatus().ambulance,'arriving','Queued vehicle starts after every intern has returned');tick(groupEnd+9001);clock=groupEnd+10000;
assert.equal(traffic.getStatus().rightOfWay,null,'Exclusive right of way is released after the group and queued vehicle complete');
// Start another RAM visit then hide the stage: both vehicle and visitor must cancel.
now=clock;pickupTrigger.events.click();tick(clock+4000);assert.equal(driverSprite.hidden,false);
width=500;events.resize();assert.equal(driverSprite.hidden,true);assert.equal(frames.size,0);width=1363;events.resize();
mainDoor.events.click();tick(now+100);assert.equal(village.getStatus().internCount,5);
trigger.events.click();document.hidden=true;documentEvents.visibilitychange();assert.equal(village.getStatus().internGroup,'idle');assert.ok(internNodes.every(n=>n.hidden));assert.equal(frames.size,0,'Hiding a group cancels its queued vehicles too');document.hidden=false;
trigger.events.click();width=500;events.resize();assert.equal(frames.size,0,'Hiding the village cancels the trip');
width=1363;events.resize();trigger.events.click();document.hidden=true;documentEvents.visibilitychange();assert.equal(frames.size,0);document.hidden=false;
trigger.events.click();village.dispose();village.dispose();assert.equal(frames.size,0);assert.equal(app.children.length,0);assert.equal(Object.keys(documentEvents).length,0);assert.equal(mountains.villageHost.children.length,0);assert.equal(intervals.size,0);assert.equal(Object.keys(events).length,0);
const sound={pending:true,elapsedMs:0,durationMs:9000,stop(){this.stopped=true;}};
const synced=createChristmasVillage(mountains.villageHost,app,{audio:{play:()=>sound}});
now=0;const [syncTrigger,syncSprite]=app.children[0].children;syncTrigger.events.click();tick(500);assert.equal(syncSprite.hidden,true,'Wait offscreen while audio starts');
sound.pending=false;tick(600);assert.equal(synced.getStatus().ambulance,'arriving');
sound.elapsedMs=3000;tick(8000);assert.equal(synced.getStatus().ambulance,'parked','Use audio clock even if animation wall time advances');
sound.elapsedMs=6000;tick(9000);assert.equal(synced.getStatus().ambulance,'leaving');
sound.elapsedMs=9000;tick(9500);assert.equal(synced.getStatus().ambulance,'idle');assert.equal(sound.stopped,true);synced.dispose();assert.equal(frames.size,0);
// An active vehicle finishes safely, then interns jump ahead of already queued cars.
now=0;const priorityTraffic=createSidewalkTraffic(),prioritised=createChristmasVillage(mountains.villageHost,app,{traffic:priorityTraffic});
const queueControls=app.children[0].children;
queueControls[0].events.click();tick(0);queueControls[2].events.click();queueControls[7].events.click();
assert.equal(prioritised.getStatus().pickup,'queued');assert.equal(prioritised.getStatus().internGroup,'queued');
tick(9001);assert.equal(prioritised.getStatus().internCount,5,'Interns get the next turn ahead of the earlier car request');
assert.equal(prioritised.getStatus().pickup,'queued');assert.equal(priorityTraffic.getStatus().rightOfWay,'interns');
for(let t=9051;t<69001&&prioritised.getStatus().internGroup!=='idle';t+=50)tick(t);
assert.equal(prioritised.getStatus().internGroup,'idle');assert.equal(prioritised.getStatus().pickupModel,'ram-2500','Queued car resumes when the entire group is back inside');
prioritised.stopPreview();
prioritised.previewVehicle('jimny');
tick(now+3000);
assert.equal(prioritised.getStatus().pickupModel,'jimny','Preview selects Jimny without cycling');
const previewPickup=queueControls[3],previewDoctor=queueControls[6];
const initialHeight=parseFloat(previewPickup.style.height),initialDoctorHeight=parseFloat(previewDoctor.style.height);
const initialCenter=parseFloat(previewPickup.style.left)+parseFloat(previewPickup.style.width)/2;
prioritised.setPreviewSettings({pickupScale:1.2,pickupOffset:30,visitorScale:1.25});
assert.ok(Math.abs(parseFloat(previewPickup.style.height)/initialHeight-1.2)<.001);
assert.ok(Math.abs(parseFloat(previewDoctor.style.height)/initialDoctorHeight-1.25)<.001);
assert.ok(Math.abs(parseFloat(previewPickup.style.left)+parseFloat(previewPickup.style.width)/2-initialCenter-30)<.001);
prioritised.previewVehicle('silverado');
tick(now+1);
assert.equal(prioritised.getStatus().pickupModel,'silverado','New preview replaces an active visit');
assert.equal(previewDoctor.hidden,true,'Replacing the preview clears its visitor');
prioritised.stopPreview();
assert.equal(prioritised.getStatus().pickup,'idle');assert.equal(frames.size,0);
const deliveryStart=now,deliveryBike=queueControls[13],deliveryCourier=queueControls[14],deliveryPhases=new Set();
prioritised.previewVehicle('delivery');
tick(deliveryStart+1000);
assert.equal(prioritised.getStatus().delivery,'arriving');
assert.equal(deliveryBike.hidden,false);assert.equal(deliveryCourier.hidden,true);
assert.ok(parseFloat(deliveryBike.style.height)<65,'Motorcycle fits pedestrian scale even with preview enlargement');
assert.ok(!queueControls.some(node=>node.className==='christmas-delivery-trigger'),'No delivery sign remains');
const deliveryStop=prioritised.getStatus().deliveryStopMs;
queueControls[0].events.click();
assert.equal(prioritised.getStatus().ambulance,'queued','Ambulance waits until the food delivery is complete');
for(let t=deliveryStart+3000;t<deliveryStart+3000+deliveryStop;t+=50){
 tick(t);deliveryPhases.add(prioritised.getStatus().delivery);
 assert.equal(deliveryCourier.hidden,false);
 assert.ok(Number.isFinite(parseFloat(deliveryCourier.style.bottom)));
 assert.equal(queueControls[1].hidden,true,'Delivery and ambulance never share the route');
}
assert.deepEqual([...deliveryPhases],['getting-out','walking-to-door','delivering','returning','getting-in']);
tick(deliveryStart+3000+deliveryStop+1);
assert.equal(prioritised.getStatus().delivery,'leaving');assert.equal(deliveryCourier.hidden,true);
tick(deliveryStart+6000+deliveryStop+1);
assert.equal(prioritised.getStatus().delivery,'idle');assert.equal(deliveryBike.hidden,true);
assert.equal(prioritised.getStatus().ambulance,'arriving','Delivery releases the waiting vehicle');
prioritised.previewVehicle('delivery');tick(now+3200);
assert.equal(deliveryCourier.hidden,false);
prioritised.stopPreview();assert.equal(deliveryCourier.hidden,true);assert.equal(deliveryBike.hidden,true);
assert.equal(frames.size,0,'Stopping delivery cancels its animation frame');
// Random deliveries wait 45–120 seconds and obey the lane queue.
prioritised.stopPreview();
suppressRandomDeliveries=false;
const savedRandom=Math.random;Math.random=()=>0;
now+=1000;events.resize();const randomStart=now;
tick(randomStart+44999);events.resize();assert.equal(prioritised.getStatus().delivery,'idle');
queueControls[0].events.click();
tick(randomStart+45000);events.resize();assert.equal(prioritised.getStatus().delivery,'queued');
tick(randomStart+54001);assert.equal(prioritised.getStatus().delivery,'arriving');
prioritised.stopPreview();
document.hidden=true;events.resize();now+=200000;document.hidden=false;events.resize();
assert.equal(prioritised.getStatus().delivery,'idle','Returning to a hidden tab starts a fresh interval');
Math.random=savedRandom;
prioritised.dispose();assert.equal(priorityTraffic.getStatus().rightOfWay,null);assert.equal(frames.size,0);assert.equal(intervals.size,0);
mountains.dispose();assert.equal(host.children.length,0);
console.log('OK: separate door hitboxes, four-model rotation, ordered relative heights, parking under left windows, matched lateral scale, RAM doctor walk/wave/return and engine cues, five unique interns in a staggered round trip, crossing/vehicle serialization, extended RAM stop, serialized vehicle requests without overlap, visibility and disposal.');
