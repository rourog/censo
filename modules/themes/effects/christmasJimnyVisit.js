const ASSETS=new URL('../../../assets/themes/christmas/scene/',import.meta.url);
// Standing frames contain about 222 opaque rows, matching the other clinicians at 49 px.
const DOCTOR={file:'jimny-doctor-v1.png',width:2172,height:724,scale:.22,frames:[
  [306,10,441,232],[1031,10,1133,233],[1725,10,1862,232],
  [289,264,464,471,340],[1002,290,1176,470,1070],[1739,247,1855,471],
  [311,495,446,714],[1024,495,1133,713],[1725,495,1863,713]
]};
const SPIDER={file:'jimny-black-widow-v1.png',width:1263,height:1246,scale:.038,frames:[
  [159,246,504,500],[701,241,1087,500],[160,823,537,1068],[720,818,1078,1068]
]};
const WALK=[0,1,2,1],CRAWL=[1,2,3,2];
const PICKUP_POSES=['reaching','collecting','holding'];
const STEP_OUT_MS=450,PICKUP_FRAME_MS=380,BOARD_MS=450;
const DOCTOR_HALF_WIDTH=90*DOCTOR.scale,VEHICLE_GAP=4,REACH=95*DOCTOR.scale;
const mix=(from,to,t)=>from+(to-from)*t;

function getRoute(geometry,parkedRight){
  const door=geometry.hospitalLeft+geometry.hospitalWidth*224/720;
  const scale=geometry.visitorScale??1,reach=REACH*scale;
  const parked=parkedRight+VEHICLE_GAP+DOCTOR_HALF_WIDTH*scale;
  const meeting=parked+Math.max(0,door-parked-reach)/2;
  return {door,parked,meeting,spider:meeting+reach};
}

export function jimnyVisitTiming(geometry,parkedRight,arrivalMs){
  const {parked,meeting}=getRoute(geometry,parkedRight);
  const walkMs=Math.max(450,(meeting-parked)/34*1000);
  return {arrivalMs,walkMs,stopMs:STEP_OUT_MS+2*walkMs+3*PICKUP_FRAME_MS+BOARD_MS};
}

function createSprite(controls,className,sheet){
  const node=document.createElement('span');
  node.className='christmas-ambulance '+className;
  node.setAttribute('aria-hidden','true');
  node.hidden=true;
  node.style.backgroundImage='url("'+new URL(sheet.file,ASSETS).href+'")';
  node.style.backgroundSize=(sheet.width*sheet.scale)+'px '+(sheet.height*sheet.scale)+'px';
  controls.append(node);
  return node;
}

function paintSprite(node,sheet,index,x,ground,multiplier=1){
  const {frames}=sheet,scale=sheet.scale*multiplier;
  node.style.backgroundSize=(sheet.width*scale)+'px '+(sheet.height*scale)+'px';
  // The two-pixel margin keeps antialiased outlines inside the crop.
  const [left,top,right,bottom,anchor=(left+right)/2]=frames[index];
  node.style.left=(x+(left-2-anchor)*scale)+'px';
  node.style.bottom=(ground-2*scale)+'px';
  node.style.width=((right-left+4)*scale)+'px';
  node.style.height=((bottom-top+4)*scale)+'px';
  node.style.backgroundPosition=(-(left-2)*scale)+'px '+(-(top-2)*scale)+'px';
  node.hidden=false;
}

export function createJimnyVisit(controls){
  const spider=createSprite(controls,'christmas-jimny-spider',SPIDER);
  const doctor=createSprite(controls,'christmas-jimny-doctor',DOCTOR);
  let state='hidden',footprints=[];
  function hide(){
    spider.hidden=true;
    doctor.hidden=true;
    state='hidden';
    footprints=[];
  }
  function drawSpider(frame,x,ground){
    paintSprite(spider,SPIDER,frame,x,ground);
    footprints.push({x,ground,halfWidth:7,lane:1});
  }
  function paint(elapsed,geometry,parkedRight,timing){
    const {arrivalMs,walkMs,stopMs}=timing;
    let t=elapsed-arrivalMs;
    if(t>=stopMs){hide();return;}
    const route=getRoute(geometry,parkedRight);
    const parkedGround=geometry.parkingBottom+4,meetingGround=geometry.pedestrianBottom+22;
    footprints=[];
    if(t<0){
      const progress=Math.min(1,elapsed/(arrivalMs-250));
      state=progress<1?'spider-crawling':'spider-waiting';
      drawSpider(progress<1?CRAWL[Math.floor(elapsed/115)%4]:0,
        mix(route.door,route.spider,progress),mix(geometry.sidewalkBack,meetingGround,progress));
      return;
    }

    let progress=0,frame=1,carrying=false;
    if(t<STEP_OUT_MS)state='getting-out';
    else if((t-=STEP_OUT_MS)<walkMs){
      state='walking-to-spider';progress=t/walkMs;frame=WALK[Math.floor(t/145)%4];
    }else if((t-=walkMs)<3*PICKUP_FRAME_MS){
      const pose=Math.floor(t/PICKUP_FRAME_MS);
      state=PICKUP_POSES[pose];progress=1;frame=3+pose;carrying=pose===2;
    }else if((t-=3*PICKUP_FRAME_MS)<walkMs){
      state='returning';progress=1-t/walkMs;frame=6+WALK[Math.floor(t/145)%4];carrying=true;
    }else{
      state='getting-in';frame=7;carrying=true;
    }
    if(carrying)spider.hidden=true;
    else drawSpider(0,route.spider,meetingGround);
    const x=mix(route.parked,route.meeting,progress),ground=mix(parkedGround,meetingGround,progress);
    const scale=geometry.visitorScale??1;
    paintSprite(doctor,DOCTOR,frame,x,ground,scale);
    footprints.push({x,ground,halfWidth:65*DOCTOR.scale*scale,lane:ground<meetingGround-8?0:1});
  }
  return {paint,hide,getFootprints:()=>footprints,
    getStatus:()=>({jimnyVisit:state,jimnyDoctorVisible:!doctor.hidden,jimnySpiderVisible:!spider.hidden}),
    dispose(){hide();spider.remove();doctor.remove();}};
}
