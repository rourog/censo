import {getVehicleParkingPose,getVehicleStreetBounds,VEHICLE_PARKED_SCALE,VEHICLE_SIZE} from './christmasStageLayout.js?v=3.95.0';
import {createRamDriver,ramVisitTiming} from './christmasRamDriver.js?v=3.94.0';
import {createJimnyVisit,jimnyVisitTiming} from './christmasJimnyVisit.js?v=3.94.0';
/* One decorative pickup: independent from ambulance dispatch and clinical state. */
const ASSETS=new URL('../../../assets/themes/christmas/scene/',import.meta.url);
const ARRIVAL_MS=3000,STOP_MS=3000,EXIT_MS=3000;
const SILVERADO_ARRIVAL_MS=10704;
const ARRIVAL_SOUNDS={'ram-2500':'ramArrival',silverado:'silveradoArrival'};
const EXIT_SOUNDS={'ram-2500':'ramExit',civic:'compactExit',jimny:'compactExit'};
// Opaque artwork bounds, excluding empty cell margins. Every view shares one visible height.
const FRAMES={
  'ram-2500':[[15,115,334,166],[377,115,334,166],[739,115,334,166],[1100,115,335,166],[13,477,337,167],[375,477,336,167],[738,477,336,167],[1099,477,336,167],[50,793,261,229],[413,793,260,229],[775,793,260,229],[1138,793,260,229]],
  silverado:[[14,113,335,169],[375,113,336,169],[737,114,336,168],[1099,113,336,169],[14,476,336,169],[375,476,336,169],[737,476,336,169],[1099,476,336,169],[48,795,266,228],[410,795,266,228],[772,795,266,228],[1134,795,266,228]],
  civic:[[14,126,335,135],[376,126,334,135],[738,126,335,135],[1100,126,334,135],[14,367,335,135],[376,367,334,136],[738,367,335,135],[1100,367,334,136],[55,601,253,186],[416,601,254,186],[778,601,254,186],[1140,601,254,186],[56,870,250,187],[418,870,250,187],[780,870,250,187],[1142,870,250,187]],
  // The two side views start at y=121 and y=362, with a transparent gap between them.
  jimny:[
    [43,121,289,165],[405,121,289,165],[767,121,289,165],[1129,121,289,165],
    [31,362,293,165],[394,362,293,165],[755,362,294,165],[1118,362,293,165],
    [66,583,230,211],[428,583,230,211],[790,583,230,211],[1152,583,230,211],
    [61,856,239,209],[423,856,239,209],[786,856,238,209],[1147,856,239,209]
  ]
};
const VEHICLES=['ram-2500','silverado','civic','jimny'];
const ENGINE_START=['vehicleStart',4920];
const STARTS={
  'ram-2500':[ENGINE_START],
  silverado:[['silveradoStart',15000],ENGINE_START],
  civic:[['civicStart',3945]],
  jimny:[ENGINE_START]
};
const HEIGHT={"ram-2500":1,silverado:1,civic:.70,jimny:.86};
const SHEETS={"ram-2500":[1448,1086],"silverado":[1448,1086],"civic":[1448,1086],"jimny":[1448,1086]};
function getParkingMetrics(model,{hospitalWidth,hospitalLeft}){
  const baseSize=Math.min(108,hospitalWidth*115/720*.95)*VEHICLE_SIZE;
  const visibleHeight=229*baseSize/362*HEIGHT[model],center=hospitalLeft+hospitalWidth*55/720;
  const [, ,frontWidth,frontHeight]=FRAMES[model][8];
  const halfWidth=frontWidth*visibleHeight/frontHeight*VEHICLE_PARKED_SCALE/2;
  return {visibleHeight,center,left:center-halfWidth,right:center+halfWidth};
}
export function createChristmasPickup(controls,{getGeometry,isVisible,requestLane,releaseLane,ownsLane,audio,traffic}){
  const trigger=document.createElement('button');trigger.type='button';trigger.className='christmas-hospital-trigger';
  trigger.setAttribute('aria-label','Llamar un vehículo desde urgencias');trigger.title='Acceso peatonal de urgencias';
  const sprite=document.createElement('span');sprite.className='christmas-ambulance christmas-pickup';sprite.setAttribute('aria-hidden','true');sprite.hidden=true;
  controls.append(trigger,sprite);
  const driver=createRamDriver(controls);
  const jimny=createJimnyVisit(controls);
  let trip=null,frame=0,disposed=false,queued=false,nextModel=0;
  function hideVisitors(){
    driver.hide();jimny.hide();
    traffic?.setGuests('ram-driver',[]);traffic?.setGuests('jimny-visit',[]);
  }
  function cancel(){const active=!!trip;if(frame)cancelAnimationFrame(frame);frame=0;trip?.sound?.stop();trip?.startSound?.stop();trip=null;traffic?.setVehicle('pickup',null);hideVisitors();queued=false;sprite.hidden=true;trigger.disabled=false;if(active)releaseLane();}
  function start(now,selectedModel){
    const model=selectedModel||VEHICLES[nextModel++%VEHICLES.length];
    const arrivalMs=model==='silverado'?SILVERADO_ARRIVAL_MS:ARRIVAL_MS;
    const geometry=getGeometry(),parking=parkingMetrics(model,geometry);
    const visitTiming=model==='ram-2500'?ramVisitTiming(geometry,parking.right):
      model==='jimny'?jimnyVisitTiming(geometry,parking.right,arrivalMs):null;
    trip={model,direction:Math.random()<.5?1:-1,started:now,phase:'arriving',arrivalMs,visitTiming,sound:audio?.play(ARRIVAL_SOUNDS[model])};
    sprite.style.backgroundImage='url("'+new URL(model+'.webp',ASSETS).href+'")';trigger.disabled=true;
    reserveBay(parking);
  }
  function parkingMetrics(model,geometry){
    const parking=getParkingMetrics(model,geometry),scale=geometry.pickupScale??1;
    const center=parking.center+(geometry.pickupOffset??0),half=(parking.right-parking.left)*scale/2;
    return {center,visibleHeight:parking.visibleHeight*scale,left:center-half,right:center+half};
  }
  function reserveBay({left,right}){
    traffic?.setVehicle('pickup',trip.departedAt==null||performance.now()-trip.departedAt<650?{left,right}:null);
  }
  function playStarter(now,index){
    trip.startIndex=index;
    trip.startingAt=now;
    trip.startSound=audio?.play(STARTS[trip.model][index][0]);
  }
  function paint(now){
    if(!trip)return;
    if(!ownsLane()){sprite.hidden=true;hideVisitors();return;}
    const geometry=getGeometry();
    const parking=parkingMetrics(trip.model,geometry);
    const {center,visibleHeight}=parking;
    const elapsed=Math.max(0,now-trip.started);
    const stopMs=trip.visitTiming?.stopMs||STOP_MS;
    const {arrivalMs}=trip,parkEnd=arrivalMs+stopMs;
    if(elapsed>=arrivalMs&&!trip.arrivalStopped){trip.sound?.stop();trip.arrivalStopped=true;}
    if(elapsed>=parkEnd&&trip.startingAt==null){
      hideVisitors();playStarter(now,0);
    }
    if(trip.startingAt!=null&&trip.departedAt==null){
      const sequence=STARTS[trip.model],waited=now-trip.startingAt,duration=sequence[trip.startIndex][1];
      const done=!trip.startSound||trip.startSound.finished||trip.startSound.elapsedMs==null;
      // Allow delayed media completion, with a bounded fallback for stalled playback.
      if(waited>=duration&&(done||waited>=duration+2000)){
        trip.startSound?.stop();
        const next=trip.startIndex+1;
        if(next<sequence.length)playStarter(now,next);
        else{
          trip.departedAt=now;
          trip.sound=audio?.play(EXIT_SOUNDS[trip.model]);
        }
      }
    }
    const parked=elapsed>=arrivalMs&&trip.departedAt==null;
    const departureElapsed=trip.departedAt==null?null:now-trip.departedAt;
    const pose=getVehicleParkingPose(elapsed+ARRIVAL_MS-arrivalMs,departureElapsed,geometry);
    let row=pose.front?2:trip.direction===1?0:1,column=pose.front?0:Math.floor(elapsed/120)%4;
    const [sourceX,sourceY,sourceWidth,sourceHeight]=FRAMES[trip.model][row*4+column];
    const factor=visibleHeight/sourceHeight,size=sourceWidth*factor,height=visibleHeight;
    const target=center-size/2;
    const streetBounds=getVehicleStreetBounds(geometry.width,size);
    let x=target;
    if(elapsed<arrivalMs){
      const t=Math.min(1,elapsed/(arrivalMs-650)),start=trip.direction===1?streetBounds.left:streetBounds.right;
      x=start+(target-start)*(1-(1-t)**2);trip.phase='arriving';
    }else if(parked){trip.phase=elapsed<parkEnd?'parked':'starting';}
    else if(now-trip.departedAt<EXIT_MS){
      const t=Math.max(0,(departureElapsed-650)/(EXIT_MS-650)),end=trip.direction===1?streetBounds.right:streetBounds.left;
      x=target+(end-target)*t*t;trip.phase='leaving';
    }else {cancel();return;}
    if(elapsed<parkEnd&&trip.model==='jimny'){
      jimny.paint(elapsed,geometry,parking.right,trip.visitTiming);
      traffic?.setGuests('jimny-visit',jimny.getFootprints());
    }
    if(elapsed>=arrivalMs&&elapsed<parkEnd&&trip.model==='ram-2500'){
      driver.paint(elapsed-arrivalMs,geometry,parking.right,trip.visitTiming);
      traffic?.setGuests('ram-driver',driver.getFootprint());
    }
    reserveBay(parking);
    sprite.style.transformOrigin='50% 100%';sprite.style.transform='translateY(-'+pose.lift+'px) scale('+pose.scale+')';
    sprite.style.width=size+'px';sprite.style.height=height+'px';sprite.style.left=x+'px';sprite.style.bottom=(geometry.vehicleBottom)+'px';
    sprite.style.backgroundSize=(SHEETS[trip.model][0]*factor)+'px '+(SHEETS[trip.model][1]*factor)+'px';sprite.style.backgroundPosition=(-sourceX*factor)+'px '+(-sourceY*factor)+'px';sprite.hidden=false;
  }
  function animate(now){
    frame=0;if(disposed||!isVisible()||document.hidden){cancel();return;}
    paint(now);if(trip)frame=requestAnimationFrame(animate);
  }
  function launch(selectedModel){
    const model=typeof selectedModel==='string'?selectedModel:null;
    if(model&&!VEHICLES.includes(model))return;
    if(disposed||!isVisible()||document.hidden||trip||queued)return;
    queued=true;trigger.disabled=true;
    requestLane(()=>{
      queued=false;
      if(disposed||!isVisible()||document.hidden){trigger.disabled=false;releaseLane();return;}
      start(performance.now(),model);frame=requestAnimationFrame(animate);
    });
  }
  trigger.addEventListener('click',launch);
  function layout(){
    const {hospitalWidth,hospitalLeft,bottom}=getGeometry();
    // Only the pedestrian urgent-care door, not the sign, wall or ambulance bay.
    trigger.style.left=(hospitalLeft+hospitalWidth*205/720)+'px';trigger.style.width=(hospitalWidth*38/720)+'px';
    trigger.style.bottom=(bottom+hospitalWidth*26/720)+'px';trigger.style.height=(hospitalWidth*30/720)+'px';
    if(trip?.phase==='parked'||trip?.phase==='starting'||(trip?.phase==='arriving'&&trip.model==='jimny'))paint(performance.now());
  }
  return {layout,cancel,launch,getStatus:()=>({...driver.getStatus(),...jimny.getStatus(),pickupArrivalMs:trip?.arrivalMs||ARRIVAL_MS,pickupStartMs:trip?STARTS[trip.model].reduce((ms,[,duration])=>ms+duration,0):0,pickupStopMs:trip?.visitTiming?.stopMs||STOP_MS,pickup:queued?'queued':trip?.phase||'idle',pickupModel:trip?.model||null,pickupLimit:1,pickupParking:'three-left-windows',vehicleOrder:VEHICLES,nextVehicle:VEHICLES[nextModel%VEHICLES.length]}),
    dispose(){disposed=true;cancel();trigger.removeEventListener('click',launch);trigger.remove();sprite.remove();driver.dispose();jimny.dispose();}};
}
