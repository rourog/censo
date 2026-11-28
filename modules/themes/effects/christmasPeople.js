import {canUseCast} from './christmasSpecialCast.js?v=3.86.0';
/* People share the single festive appearance slot with deer. No clinical data. */
export const HOLIDAY_PEOPLE=['xmas_santa_3.png','xmas_misses_3.png','xmas_jesus_3.png','gnomea_mv.png'];
export const MEDICAL_PEOPLE=['doctor-coat.webp','doctor-navy.webp','doctor-pink-chestnut.webp','doctor-pink-blonde.webp','doctor-olive.webp'];
export const PERSON_CAST=[...HOLIDAY_PEOPLE,...MEDICAL_PEOPLE].map(file=>({file,width:78,height:108,
  sheetWidth:234,sheetHeight:432,scale:1,animal:false,holiday:HOLIDAY_PEOPLE.includes(file)}));
// The generated sheets have unequal margins. Atlas coordinates align feet and centers
// without altering the approved artwork or stretching individual walking frames.
const ATLAS={"doctor-coat.webp":[[31.35429,-1.23429],[123.15429,-1.23429],[213.87429,-1.23429],[31.66286,108.92571],[123.15429,108.92571],[214.64571,108.61714],[31.50857,218.77714],[123.0,219.08571],[213.72,218.77714],[32.28,332.02286],[123.0,332.02286],[214.64571,332.02286]],"doctor-navy.webp":[[32.28,-0.61714],[123.30857,-0.61714],[215.41714,-0.61714],[31.97143,109.23429],[123.92571,109.23429],[215.72571,109.23429],[31.50857,218.77714],[123.15429,218.77714],[214.64571,218.77714],[32.58857,332.64],[123.77143,332.64],[215.57143,332.64]],"doctor-olive.webp":[[32.28,0.61714],[123.77143,0.61714],[215.10857,0.61714],[31.66286,110.16],[123.92571,110.16],[216.34286,110.46857],[31.81714,220.32],[123.61714,220.32],[214.64571,220.32],[32.89714,333.25714],[124.08,333.25714],[214.8,333.25714]],"doctor-pink-blonde.webp":[[30.73714,1.54286],[122.38286,1.54286],[213.87429,1.54286],[32.58857,110.16],[123.92571,110.16],[216.03429,110.16],[31.50857,220.32],[123.46286,220.32],[214.8,220.32],[32.12571,333.87429],[123.92571,333.87429],[215.41714,333.87429]],"doctor-pink-chestnut.webp":[[33.36,0.30857],[124.23429,0.30857],[215.57143,0.30857],[33.82286,109.54286],[124.54286,109.54286],[216.34286,109.54286],[30.42857,220.01143],[122.07429,219.70286],[213.10286,220.01143],[32.12571,332.64],[123.92571,332.64],[215.41714,332.64]]};
for(const cast of PERSON_CAST)if(ATLAS[cast.file])Object.assign(cast,{sheetWidth:1058*108/350,sheetHeight:1487*108/350,frames:ATLAS[cast.file],imageVersion:2});

// Adult ground-to-eye landmarks; the small elf retains its original scale.
export const EYE_HEIGHT=50;
const EYES={'xmas_santa_3.png':52,'xmas_misses_3.png':52,'xmas_jesus_3.png':53,'gnomea_mv.png':33,
  'doctor-coat.webp':59,'doctor-navy.webp':60,'doctor-pink-chestnut.webp':59,'doctor-pink-blonde.webp':59,'doctor-olive.webp':59};
for(const cast of PERSON_CAST){cast.eyeHeight=EYES[cast.file];cast.scale=cast.file==='gnomea_mv.png'?1:EYE_HEIGHT/cast.eyeHeight;}
const GUARD_SHEETS=[
  {file:'security-heavy-v2.png',sourceHeight:311,frames:[
    [118,58,338,360],[417,58,643,361],[719,58,939,360],
    [133,417,312,711],[444,417,601,711],[736,417,916,711],
    [142,768,317,1063],[456,768,609,1063],[736,768,923,1063],
    [125,1126,342,1437],[422,1126,640,1437],[721,1126,936,1437]
  ]},
  {file:'security-slim-v2.png',sourceHeight:293,frames:[
    [156,56,304,346],[454,55,604,346],[752,55,901,345],
    [159,416,302,697],[460,415,600,697],[759,416,898,697],
    [156,769,300,1050],[454,769,600,1051],[752,769,896,1051],
    [156,1129,306,1422],[458,1129,600,1422],[754,1129,901,1422]
  ]}
];
// Normalize the visible body height, excluding transparent atlas margins.
export const GUARD_CAST=GUARD_SHEETS.map(({file,sourceHeight,frames})=>{
  const factor=76/sourceHeight;
  return {file,width:78,height:80,sheetWidth:1058*factor,sheetHeight:1487*factor,
    scale:1,animal:false,guard:true,holiday:false,
    frames:frames.map(([left,,right,bottom])=>[((left+right)/2)*factor-39,(bottom+2)*factor-80])};
});
PERSON_CAST.push(...GUARD_CAST);
export const PEOPLE_PORTALS=['left','right','urgencias','principal'];
export function createPeopleTraffic(actors,{random,stage,traffic}){
  const holiday=PERSON_CAST.filter(c=>c.holiday),medical=PERSON_CAST.filter(c=>!c.holiday);
  let nextHoliday=1,nextMedical=2;
  const actorWidth=actor=>actor.cast.width*stage().scale*actor.cast.scale;
  const isDoor=point=>point==='urgencias'||point==='principal';
  function choose(actor){
    for(let i=0;i<holiday.length;i++){
      const candidate=holiday[(nextHoliday+i)%holiday.length];
      if(canUseCast(actors,actor,candidate)){nextHoliday=(nextHoliday+i+1)%holiday.length;return candidate;}
    }
    const pool=medical;
    for(let i=0;i<pool.length;i++){
      const cast=pool[nextMedical++%pool.length];
      if(canUseCast(actors,actor,cast))return cast;
    }
    return actor.cast;
  }
  const available=()=>PEOPLE_PORTALS.filter(point=>stage().hospitalVisible||!isDoor(point));
  const pick=pool=>pool[Math.min(pool.length-1,Math.floor(random(0,pool.length)))];
  const portals=actor=>actor.cast.guard?available().filter(isDoor):available();
  function selectPoint(actor){return pick(portals(actor));}
  function destination(origin,actor){return pick(portals(actor).filter(point=>point!==origin));}
  function portal(actor){
    const geometry=stage();
    return geometry.hospitalLeft+geometry.hospitalWidth*(actor.point==='urgencias'?224:394)/720-actorWidth(actor)/2;
  }
  function doorDepth(actor){
    const geometry=stage();
    return Math.max(0,geometry.sidewalkBack-(geometry.pedestrianBottom+6+(actor.guideOffset||0)));
  }
  function reset(actor){
    actor.state='walking';actor.stateTime=0;actor.depth=0;actor.shrink=1;actor.clip=0;actor.opacity=1;
    actor.origin=actor.origin||(actor.direction>0?'left':'right');
    actor.point=actor.destination=destination(actor.origin,actor);
    if(!isDoor(actor.point))actor.direction=actor.point==='left'?-1:1;
  }
  function disappear(actor){actor.state='inside';actor.stateTime=0;actor.wait=random(.8,2);actor.opacity=0;actor.pendingSpawn=false;}
  function update(actor,dt){
    if(!actor.state)reset(actor);
    actor.stateTime+=dt;
    const move=next=>{const resolved=traffic?traffic.move(actor,next,dt):next;if(resolved===actor.x&&next!==actor.x)actor.stateTime-=dt;actor.x=resolved;};
    if(actor.state==='walking'){
      if(actor.rest>0){actor.rest=Math.max(0,actor.rest-dt);return;}
      const w=actorWidth(actor),viewport=stage().width;
      // Once outside, finish that edge exit. Never pull an offscreen walker to a door.
      if(actor.x+w<=0||actor.x>=viewport){disappear(actor);return;}
      if(isDoor(actor.point)&&stage().hospitalVisible){
        const target=portal(actor),distance=target-actor.x;
        actor.direction=distance<0?-1:1;
        const step=actor.speed*dt;
        if(Math.abs(distance)<=step){move(target);if(Math.abs(actor.x-target)<.01){actor.state='entering';actor.stateTime=0;actor.rest=0;}}
        else move(actor.x+actor.direction*step);
      }else{
        if(isDoor(actor.point)){actor.point=actor.destination=actor.direction<0?'left':'right';}
        actor.direction=actor.point==='left'?-1:1;
        move(actor.x+actor.direction*actor.speed*dt);
        if(actor.x+w<=0||actor.x>=viewport)disappear(actor);
      }
    }else if(actor.state==='entering'){
      actor.x=portal(actor);
      const t=Math.min(1,actor.stateTime/.8);
      actor.depth=doorDepth(actor)*t;
      actor.shrink=1-.2*t;actor.opacity=t<.65?1:(1-t)/.35;
      if(t===1)disappear(actor);
    }else if(actor.state==='inside'){
      if(actor.stateTime>=actor.wait){
        if(!actor.pendingSpawn){
          actor.cast=choose(actor);
          if(actor.cast.guard&&!stage().hospitalVisible)return;
          actor.origin=selectPoint(actor);actor.destination=destination(actor.origin,actor);actor.point=actor.origin;actor.pendingSpawn=true;
          actor.speed=random(32,44);
        }
        if(!canUseCast(actors,actor,actor.cast))actor.cast=choose(actor);
        if(actor.cast.guard&&!stage().hospitalVisible)return;
        if(isDoor(actor.origin)&&!stage().hospitalVisible){actor.origin=selectPoint(actor);actor.destination=destination(actor.origin,actor);actor.point=actor.origin;}
        const x=isDoor(actor.origin)?portal(actor):actor.origin==='left'?-actorWidth(actor):stage().width;
        if(traffic&&!traffic.canSpawn(actor,x,isDoor(actor.origin)?stage().sidewalkBack:undefined))return;
        actor.x=x;actor.pendingSpawn=false;actor.stateTime=0;actor.clip=0;actor.depth=0;actor.rest=0;
        if(isDoor(actor.origin)){
          actor.state='exiting';actor.depth=doorDepth(actor);actor.shrink=.8;actor.opacity=0;
        }else{
          actor.point=actor.destination;actor.direction=actor.origin==='left'?1:-1;
          actor.state='arriving';actor.shrink=1;actor.opacity=1;
        }
      }
    }else if(actor.state==='exiting'){
      actor.x=portal(actor);
      const t=Math.min(1,actor.stateTime/.8);
      actor.depth=doorDepth(actor)*(1-t);
      actor.shrink=.8+.2*t;actor.opacity=Math.min(1,t/.35);
      if(t===1){actor.state='arriving';actor.stateTime=0;actor.point=actor.destination;actor.direction=isDoor(actor.point)?(portal(actor)<actor.x?-1:1):actor.point==='left'?-1:1;}
    }else if(actor.state==='arriving'){
      // Enter the scene with an already selected, distinct destination. No route rerolls.
      move(actor.x+actor.direction*actor.speed*dt);
      const entered=isDoor(actor.origin)?actor.stateTime>=.4:actor.origin==='left'?actor.x>=0:actor.x+actorWidth(actor)<=stage().width;
      if(entered){actor.state='walking';actor.stateTime=0;}
    }
  }
  function resize(actor){
    if(['entering','exiting'].includes(actor.state))actor.x=portal(actor);
    else if(actor.state==='arriving')actor.x=Math.max(-actorWidth(actor),Math.min(stage().width,actor.x));
  }
  return {update,resize,reset};
}
