import {createChristmasInterns} from './christmasInterns.js?v=3.86.0';
import {createChristmasDelivery} from './christmasDelivery.js?v=3.102.0';
import {createChristmasPickup} from './christmasPickup.js?v=3.97.0';
/* Decorative village and local ambulance interaction; no clinical state. */
import {AMBULANCE_DURATION_MS} from './christmasAudio.js';
const ASSETS=new URL('../../../assets/themes/christmas/scene/',import.meta.url);
import {HOSPITAL_RATIO,getChristmasStageLayout,getVehicleParkingPose,getVehicleStreetBounds,VEHICLE_PARKED_SCALE,VEHICLE_SIZE} from './christmasStageLayout.js?v=3.95.0';
const ARRIVE_MS=3000,STOP_MS=3000,LEAVE_MS=3000;
// Door bounds in the 720 × 115 hospital sprite (excluding pillars and pavement).
const BAY={left:97/720,bottom:26/115,width:37/720,height:30/115};
// Coordinates share the hospital's original 720 × 115 frame; pavement is a separate layer.
const RAMP_END=268/720; // Right edge of the purple pillar beside urgencias.
const MAIN_DOOR=394/720;
const ambulanceFootprint=(size,center)=>({left:center-size*VEHICLE_PARKED_SCALE*.44,right:center+size*VEHICLE_PARKED_SCALE*.44});
export function createChristmasVillage(host,app,{audio,traffic}={}){
  if(!host||!app)return {getStatus:()=>({visible:false,buildings:0}),dispose(){}};
  const hospital=document.createElement('img');hospital.className='christmas-village-hospital';
  hospital.src=new URL('hospital-delicias-building-only-v1.png',ASSETS).href;hospital.alt='';hospital.draggable=false;
  const road=document.createElement('div');road.className='christmas-village-road';road.setAttribute('aria-hidden','true');
  road.style.backgroundImage='url("'+new URL('snowy-road.webp',ASSETS).href+'")';
  const sidewalk=document.createElement('div');sidewalk.className='christmas-village-sidewalk';sidewalk.setAttribute('aria-hidden','true');
  sidewalk.style.backgroundImage='url("'+new URL('sidewalk-relief-yellow-v4.png',ASSETS).href+'")';
  const blueCurb=document.createElement('div');blueCurb.className='christmas-sidewalk-piece christmas-sidewalk-blue';
  blueCurb.style.backgroundImage='url("'+new URL('sidewalk-relief-blue-v4.png',ASSETS).href+'")';
  const ramp=document.createElement('div');ramp.className='christmas-sidewalk-piece christmas-sidewalk-ramp';
  ramp.style.backgroundImage='url("'+new URL('sidewalk-relief-ramp-v4.png',ASSETS).href+'")';
  sidewalk.append(blueCurb,ramp);
  host.append(hospital,road,sidewalk);
  // The decorative snow is aria-hidden and behind the app. Put the control in its safe empty area.
  const controls=document.createElement('div');controls.className='christmas-village-controls';
  const trigger=document.createElement('button');trigger.type='button';trigger.className='christmas-hospital-trigger';
  trigger.setAttribute('aria-label','Llamar una ambulancia a urgencias');trigger.title='Acceso de ambulancias';
  const ambulance=document.createElement('span');ambulance.className='christmas-ambulance';
  ambulance.setAttribute('aria-hidden','true');ambulance.hidden=true;
  ambulance.style.backgroundImage='url("'+new URL('ambulance-red-cross.png',ASSETS).href+'")';
  controls.append(trigger,ambulance);app.append(controls);
  let disposed=false,visible=false,trip=null,frame=0,geometry=null,ambulanceQueued=false,laneOwner=null;
  let previewSettings={};
  const vehicleQueue=[];
  function requestVehicle(kind,start){
    if(laneOwner===kind||vehicleQueue.some(item=>item.kind===kind))return;
    if(laneOwner){const request={kind,start};if(kind==='interns')vehicleQueue.unshift(request);else vehicleQueue.push(request);return;}laneOwner=kind;traffic?.setRightOfWay(kind);start();
  }
  function releaseVehicle(kind){
    if(laneOwner!==kind)return;laneOwner=null;traffic?.setRightOfWay(null);
    const next=vehicleQueue.shift();
    if(next&&visible&&!disposed&&!document.hidden){laneOwner=next.kind;traffic?.setRightOfWay(next.kind);next.start();}
  }
  function cancelVehicles(){vehicleQueue.length=0;laneOwner=null;traffic?.setRightOfWay(null);cancelTrip();pickup.cancel();interns.cancel();delivery.cancel();}
  const pickup=createChristmasPickup(controls,{getGeometry:()=>geometry,isVisible:()=>visible,requestLane:start=>requestVehicle('pickup',start),releaseLane:()=>releaseVehicle('pickup'),ownsLane:()=>laneOwner==='pickup'&&!trip,audio,traffic});
  const interns=createChristmasInterns(controls,{getGeometry:()=>geometry,isVisible:()=>visible,requestLane:start=>requestVehicle('interns',start),releaseLane:()=>releaseVehicle('interns'),ownsLane:()=>laneOwner==='interns',traffic});
  const delivery=createChristmasDelivery(controls,{getGeometry:()=>geometry,isVisible:()=>visible,requestLane:start=>requestVehicle('delivery',start),releaseLane:()=>releaseVehicle('delivery'),traffic});
  const rect=node=>node?.getClientRects?.().length?node.getBoundingClientRect():null;
  function cancelTrip(){const active=!!trip;ambulanceQueued=false;if(frame)cancelAnimationFrame(frame);frame=0;trip?.sound?.stop();trip=null;traffic?.setVehicle('ambulance',null);ambulance.hidden=true;trigger.disabled=false;if(active)releaseVehicle('ambulance');}
  function animate(now){
    frame=0;if(disposed||!visible||!trip||document.hidden||laneOwner!=='ambulance'){cancelTrip();return;}
    if(trip.sound?.pending){
      if(now-trip.started<2000){frame=requestAnimationFrame(animate);return;}
      trip.sound.stop();trip.sound=null;trip.started=now;
    }
    const audioTime=trip.sound?.elapsedMs;
    const elapsed=audioTime!=null?audioTime:now-trip.started;
    if(audioTime!=null)trip.started=now-audioTime;
    const stopMs=STOP_MS;
    const {width,hospitalWidth,hospitalLeft,bottom}=geometry;
    const size=Math.min(132,hospitalWidth/HOSPITAL_RATIO*1.1)*VEHICLE_SIZE,height=size*.75;
    // The far-left entrance between the two blue pillars is the ambulance bay.
    const target=hospitalLeft+hospitalWidth*.16-size/2;
    const streetBounds=getVehicleStreetBounds(width,size);
    const start=trip.direction===1?streetBounds.left:streetBounds.right,end=trip.direction===1?streetBounds.right:streetBounds.left;
    let x,row,phase;
    if(elapsed<ARRIVE_MS){const t=Math.min(1,elapsed/(ARRIVE_MS-650));x=start+(target-start)*(1-(1-t)**2);row=trip.direction===1?0:1;phase='arriving';}
    else if(elapsed<ARRIVE_MS+stopMs){x=target;row=2;phase='parked';}
    else if(elapsed<ARRIVE_MS+stopMs+LEAVE_MS){const t=Math.max(0,(elapsed-ARRIVE_MS-stopMs-650)/(LEAVE_MS-650));x=target+(end-target)*t*t;row=trip.direction===1?0:1;phase='leaving';}
    else {cancelTrip();return;}
    trip.phase=phase;
    const pose=getVehicleParkingPose(elapsed,elapsed>=ARRIVE_MS+stopMs?elapsed-ARRIVE_MS-stopMs:null,geometry);
    traffic?.setVehicle('ambulance',elapsed<ARRIVE_MS+stopMs+650?ambulanceFootprint(size,target+size/2):null);
    if(pose.front)row=2;
    ambulance.style.transformOrigin='50% 100%';ambulance.style.transform='translateY(-'+pose.lift+'px) scale('+pose.scale+')';
    ambulance.style.width=size+'px';ambulance.style.height=height+'px';
    ambulance.style.left=x+'px';ambulance.style.bottom=(geometry.vehicleBottom)+'px';
    ambulance.style.backgroundSize=(size*4)+'px '+(height*3)+'px';
    ambulance.style.backgroundPosition=(-Math.floor(elapsed/85)%4*size)+'px '+(-row*height)+'px';
    ambulance.hidden=false;frame=requestAnimationFrame(animate);
  }
  function launch(){
    if(disposed||!visible||trip||ambulanceQueued||document.hidden)return;
    ambulanceQueued=true;trigger.disabled=true;
    requestVehicle('ambulance',()=>{
      ambulanceQueued=false;
      trip={started:performance.now(),direction:Math.random()<.5?1:-1,phase:'arriving',sound:audio?.play('ambulance')||null};
      const size=Math.min(132,geometry.hospitalWidth/HOSPITAL_RATIO*1.1)*VEHICLE_SIZE,center=geometry.hospitalLeft+geometry.hospitalWidth*.16;traffic?.setVehicle('ambulance',ambulanceFootprint(size,center));
      frame=requestAnimationFrame(animate);
    });
  }
  function onVisibility(){if(document.hidden)cancelVehicles();}
  trigger.addEventListener('click',launch);document.addEventListener('visibilitychange',onVisibility);
  function layout(){
    if(disposed)return;
    const bounds=rect(host.parentElement),appBounds=rect(app);
    let top=rect(app.querySelector('.header'))?.bottom||80;
    const table=rect(document.getElementById('scrollTableWrapper'));
    if(app.classList.contains('table-is-active')&&table)top=Math.max(top,table.bottom);
    else for(const section of app.querySelectorAll('#content > .section')){
      const box=rect(section);if(box&&box.right>0&&box.left<innerWidth)top=Math.max(top,box.bottom);
    }
    const width=bounds?.width||0,height=bounds?.height||0;
    const stage=getChristmasStageLayout(width);
    // Static scenery stays in the background. Only moving visitors need clear space.
    const bottom=stage.hospitalBottom,available=(bounds?.bottom||0)-top-bottom-14;
    visible=!!appBounds&&width>=768&&available>=stage.hospitalHeight;
    host.hidden=!appBounds;controls.hidden=!visible;if(!visible)cancelVehicles();
    const {hospitalWidth}=stage;
    const roadVisualHeight=stage.roadHeight+stage.roadSnowOverlap;
    road.style.left='0px';road.style.width=width+'px';road.style.bottom='0px';road.style.height=roadVisualHeight+'px';
    road.style.backgroundSize='auto '+roadVisualHeight+'px';
    const sidewalkHeight=stage.sidewalkHeight,rampEnd=stage.hospitalLeft+hospitalWidth*RAMP_END;
    const blueStart=rampEnd+Math.round((hospitalWidth*(MAIN_DOOR-RAMP_END)+sidewalkHeight/2)/sidewalkHeight)*sidewalkHeight;
    sidewalk.style.left='0px';sidewalk.style.width=width+'px';sidewalk.style.bottom=stage.roadHeight+'px';
    sidewalk.style.height=sidewalkHeight+'px';sidewalk.style.backgroundSize='auto '+sidewalkHeight+'px';
    sidewalk.style.backgroundPosition=rampEnd+'px bottom';
    blueCurb.style.left=blueStart+'px';
    blueCurb.style.width=(sidewalkHeight*2)+'px';
    ramp.style.left='0px';ramp.style.width=rampEnd+'px';
    ramp.style.backgroundPosition=rampEnd+'px bottom';
    hospital.style.width=hospitalWidth+'px';hospital.style.height='auto';
    hospital.style.left=((width-hospitalWidth)/2)+'px';hospital.style.bottom=bottom+'px';
    geometry={...stage,width,bottom,...previewSettings};
    controls.style.left=(bounds?.left||0)+'px';controls.style.top=(bounds?.top||0)+'px';
    controls.style.width=width+'px';controls.style.height=height+'px';
    const hospitalHeight=hospitalWidth/HOSPITAL_RATIO;
    trigger.style.left=(geometry.hospitalLeft+hospitalWidth*BAY.left)+'px';
    trigger.style.bottom=(bottom+hospitalHeight*BAY.bottom)+'px';
    trigger.style.width=(hospitalWidth*BAY.width)+'px';trigger.style.height=(hospitalHeight*BAY.height)+'px';
    pickup.layout();interns.layout();delivery.layout();delivery.updateRandom();
  }
  const timer=window.setInterval(layout,500);window.addEventListener('resize',layout);layout();
  return {
    previewVehicle(model){cancelVehicles();layout();if(model==='ambulance')launch();else if(model==='delivery')delivery.launch();else pickup.launch(model);},
    stopPreview:cancelVehicles,
    setPreviewSettings(settings){previewSettings={...settings};layout();},
    getStatus:()=>({...pickup.getStatus(),...interns.getStatus(),...delivery.getStatus(),visible,buildings:1,hospital:'center',sidewalk:'modular',sidewalkPieces:['yellow','blue','ramp'],houses:'hidden',snowPlane:'in-front-of-snow',roadWidth:geometry?.width||0,roadHeight:getChristmasStageLayout(innerWidth).roadHeight,hospitalBottom:geometry?.bottom||0,vehicleBottom:geometry?.vehicleBottom||0,ambulance:ambulanceQueued?'queued':trip?.phase||'idle',ambulanceDurationMs:AMBULANCE_DURATION_MS,ambulanceArrivalMs:ARRIVE_MS,ambulanceStopMs:STOP_MS,ambulanceExitMs:LEAVE_MS}),
    dispose(){if(disposed)return;disposed=true;clearInterval(timer);window.removeEventListener('resize',layout);
      cancelVehicles();trigger.removeEventListener('click',launch);document.removeEventListener('visibilitychange',onVisibility);
      pickup.dispose();interns.dispose();delivery.dispose();controls.remove();hospital.remove();road.remove();sidewalk.remove();host.hidden=false;}};
}
