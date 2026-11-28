/* Special RAM visitor: one reserved person slot, no clinical state. */
const SHEET=new URL('../../../assets/themes/christmas/scene/ram-doctor.webp',import.meta.url);
// Keep the feet at the bottom of each crop and leave the previous row outside it.
const FRAME_HEIGHT=252;
const FRAMES=[
  [14.66667,33],[309.66667,30],[604.16667,33],
  [11.66667,327],[310.16667,328],[601.66667,327],
  [14.66667,623],[308.16667,623],[607.16667,623],
  [15.16667,918],[308.66667,914],[605.16667,918],
  [14.16667,1212],[308.16667,1214],[600.16667,1213],
  [2.66667,1508],[303.66667,1508],[605.16667,1508]
];
const WALK=[0,1,2,1],WAVE=[12,13,14,15,16,15,16,17,12];
// Match the roughly 49-pixel visible height of the sidewalk clinicians.
const SCALE=.65*50/58;
const HALF_WIDTH=48*SCALE,SIDE_GAP=4;
function getRoute(geometry,parkedRight){
  return {from:parkedRight+SIDE_GAP+HALF_WIDTH*(geometry.visitorScale??1),to:geometry.hospitalLeft+geometry.hospitalWidth*224/720};
}
export function ramVisitTiming(geometry,parkedRight){
  const {from,to}=getRoute(geometry,parkedRight);
  const walkMs=Math.abs(to-from)/32*1000;
  return {walkMs,stopMs:600+walkMs+2400+walkMs+600};
}
export function createRamDriver(controls){
  const node=document.createElement('span');node.className='christmas-ambulance christmas-ram-driver';node.setAttribute('aria-hidden','true');node.hidden=true;
  node.style.backgroundImage='url("'+SHEET.href+'")';controls.append(node);
  let state='hidden',footprint=null;
  function hide(){node.hidden=true;state='hidden';footprint=null;}
  function paint(elapsed,geometry,parkedRight,timing){
    if(elapsed<0||elapsed>=timing.stopMs){hide();return;}
    const {from,to}=getRoute(geometry,parkedRight);
    let x=from,index,t=elapsed;
    // Boarding and alighting are visibility cuts; keep the driver's full size.
    if(t<600){state='getting-out';index=7;}
    else if((t-=600)<timing.walkMs){state='walking-to-door';x=from+(to-from)*t/timing.walkMs;index=6+WALK[Math.floor(t/145)%4];}
    else if((t-=timing.walkMs)<2400){state='waving';x=to;index=WAVE[Math.min(8,Math.floor(t/2400*9))];}
    else if((t-=2400)<timing.walkMs){state='returning';x=to+(from-to)*t/timing.walkMs;index=3+WALK[Math.floor(t/145)%4];}
    else{state='getting-in';index=4;}
    // Walk diagonally from the parked vehicle onto the raised pedestrian plane.
    const progress=to===from?0:Math.max(0,Math.min(1,(x-from)/(to-from)));
    const ground=(geometry.parkingBottom??geometry.bottom)+(geometry.bottom-(geometry.parkingBottom??geometry.bottom))*progress;
    const scale=geometry.visitorScale??1,halfWidth=HALF_WIDTH*scale;
    footprint={x,ground:ground+4,halfWidth:13*scale,lane:0};
    const factor=108/300*SCALE*scale,[left,top]=FRAMES[index];
    node.style.width=(2*halfWidth)+'px';node.style.height=(FRAME_HEIGHT*factor)+'px';node.style.left=(x-halfWidth)+'px';node.style.bottom=(ground+4)+'px';
    node.style.backgroundSize=(887*factor)+'px '+(1774*factor)+'px';node.style.backgroundPosition=(-left*factor)+'px '+(-top*factor)+'px';
    node.hidden=false;
  }
  return {paint,hide,getFootprint:()=>footprint?[footprint]:[],getStatus:()=>({ramDriver:state,ramDriverVisible:!node.hidden}),dispose(){hide();node.remove();}};
}
