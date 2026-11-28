import {getVehicleParkingPose,getVehicleStreetBounds} from './christmasStageLayout.js?v=3.95.0';
const ROOT=new URL('../../../assets/themes/christmas/scene/',import.meta.url);
const MOTORCYCLE={file:'didi-motorcycle-v1.png',scale:.10,frames:[
  [100,97,675,631],[772,97,1346,631],[1548,216,2125,634]
]};
const COURIER={file:'didi-courier-v1.png',scale:49/315,frames:[
  [277,16,480,331],[1003,16,1139,331],[1687,19,1873,331],
  [279,381,504,698],[986,387,1170,698],[1696,387,1874,698]
]};
const ARRIVAL_MS=3000,EXIT_MS=3000,DISMOUNT_MS=450,HANDOVER_MS=1400,BOARD_MS=450;
const WALK=[0,1,2,1],RETURN=[4,5];
const mix=(a,b,t)=>a+(b-a)*t;
function route(geometry){
  const scale=geometry.pickupScale??1,courierScale=geometry.visitorScale??1;
  const center=geometry.hospitalLeft+geometry.hospitalWidth*.10+(geometry.pickupOffset??0);
  const half=(577*MOTORCYCLE.scale*scale*1.1)/2;
  const from=center+half+4+18*courierScale;
  // Keep a small gap at the doorway for the outstretched bag.
  const to=Math.max(from,geometry.hospitalLeft+geometry.hospitalWidth*224/720-8*courierScale);
  return {center,half,from,to};
}
function paintSprite(node,sheet,index,x,ground,multiplier=1){
  const [left,top,right,bottom]=sheet.frames[index],scale=sheet.scale*multiplier;
  node.style.width=(right-left+4)*scale+'px';
  node.style.height=(bottom-top+4)*scale+'px';
  node.style.left=(x-(right-left+4)*scale/2)+'px';
  node.style.bottom=(ground-2*scale)+'px';
  node.style.backgroundSize=2172*scale+'px '+724*scale+'px';
  node.style.backgroundPosition=(-(left-2)*scale)+'px '+(-(top-2)*scale)+'px';
  node.hidden=false;
}
export function createChristmasDelivery(controls,{getGeometry,isVisible,requestLane,releaseLane,traffic}){
  function sprite(sheet,className){
    const node=document.createElement('span');node.className='christmas-ambulance '+className;
    node.setAttribute('aria-hidden','true');node.hidden=true;
    node.style.backgroundImage='url("'+new URL(sheet.file,ROOT).href+'")';
    controls.append(node);return node;
  }
  const bike=sprite(MOTORCYCLE,'christmas-delivery-bike'),courier=sprite(COURIER,'christmas-delivery-courier');
  let trip=null,queued=false,disposed=false,frame=0,state='idle',nextDeliveryAt=null;
  function cancel(){
    const active=!!trip;
    if(frame)cancelAnimationFrame(frame);
    frame=0;trip=null;queued=false;state='idle';bike.hidden=true;courier.hidden=true;nextDeliveryAt=null;
    traffic?.setVehicle('delivery',null);traffic?.setGuests('delivery',[]);
    if(active)releaseLane();
  }
  function paint(now){
    const geometry=getGeometry(),path=route(geometry),elapsed=Math.max(0,now-trip.started);
    const parkEnd=ARRIVAL_MS+trip.stopMs,departure=elapsed>=parkEnd?elapsed-parkEnd:null;
    if(departure>=EXIT_MS){cancel();return;}
    const pose=getVehicleParkingPose(elapsed,departure,geometry);
    const parked=elapsed>=ARRIVAL_MS&&departure==null;
    const street=getVehicleStreetBounds(geometry.width,577*MOTORCYCLE.scale*(geometry.pickupScale??1));
    let x=path.center;
    if(elapsed<ARRIVAL_MS){
      state='arriving';
      const t=Math.min(1,elapsed/(ARRIVAL_MS-650));
      x=mix(street.left,path.center,1-(1-t)**2);
    }else if(departure!=null){
      state='leaving';
      x=mix(path.center,street.right,Math.max(0,(departure-650)/(EXIT_MS-650))**2);
    }
    paintSprite(bike,MOTORCYCLE,parked?2:0,x,geometry.vehicleBottom,geometry.pickupScale??1);
    bike.style.transformOrigin='50% 100%';
    bike.style.transform='translateY(-'+pose.lift+'px) scale('+pose.scale+')';
    traffic?.setVehicle('delivery',departure==null||departure<650?{left:path.center-path.half,right:path.center+path.half}:null);
    if(!parked){courier.hidden=true;traffic?.setGuests('delivery',[]);return;}
    let t=elapsed-ARRIVAL_MS,progress=0,index=1;
    if(t<DISMOUNT_MS)state='getting-out';
    else if((t-=DISMOUNT_MS)<trip.walkMs){
      state='walking-to-door';progress=t/trip.walkMs;index=WALK[Math.floor(t/145)%4];
    }else if((t-=trip.walkMs)<HANDOVER_MS){
      state='delivering';progress=1;index=3;
    }else if((t-=HANDOVER_MS)<trip.walkMs){
      state='returning';progress=1-t/trip.walkMs;index=RETURN[Math.floor(t/145)%2];
    }else{state='getting-in';index=4;}
    const personX=mix(path.from,path.to,progress);
    const ground=mix(geometry.parkingBottom+4,geometry.sidewalkBack,progress);
    paintSprite(courier,COURIER,index,personX,ground,geometry.visitorScale??1);
    traffic?.setGuests('delivery',[{x:personX,ground,halfWidth:16*(geometry.visitorScale??1)}]);
  }
  function animate(now){
    frame=0;
    if(disposed||!isVisible()||document.hidden){cancel();return;}
    paint(now);
    if(trip)frame=requestAnimationFrame(animate);
  }
  function launch(){
    if(disposed||queued||trip||!isVisible()||document.hidden)return;
    queued=true;
    requestLane(()=>{
      queued=false;
      if(disposed||!isVisible()||document.hidden){releaseLane();return;}
      const path=route(getGeometry()),walkMs=Math.max(450,(path.to-path.from)/32*1000);
      trip={started:performance.now(),walkMs,stopMs:DISMOUNT_MS+2*walkMs+HANDOVER_MS+BOARD_MS};
      state='arriving';frame=requestAnimationFrame(animate);
    });
  }
  return {launch,cancel,
    updateRandom(){
      // Count only uninterrupted time with a visible, animated stage.
      if(disposed||!isVisible()||document.hidden||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){nextDeliveryAt=null;return;}
      if(trip||queued)return;
      const now=performance.now();
      if(nextDeliveryAt==null)nextDeliveryAt=now+45000+Math.random()*75000;
      else if(now>=nextDeliveryAt){nextDeliveryAt=null;launch();}
    },
    layout(){
      if(trip)paint(performance.now());
    },
    getStatus:()=>({delivery:queued?'queued':state,deliveryStopMs:trip?.stopMs||0}),
    dispose(){disposed=true;cancel();bike.remove();courier.remove();}
  };
}
