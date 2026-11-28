/* Two sidewalk guides and local, predictive right of way for the intern procession. */
export const GUIDE_GAP=16;
export function createSidewalkTraffic(){
  const vehicles=new Map(),guests=new Map();let actors=[],rightOfWay=null,priorityBoxes=[],stage=()=>({scale:.65,pedestrianBottom:38});
  const half=a=>Math.max(6,a.cast.width*stage().scale*a.cast.scale*.27);
  const center=a=>a.x+a.cast.width*stage().scale*a.cast.scale/2;
  const baseGround=a=>stage().pedestrianBottom+6+(a.cast.animal?(!a.lane?6:0):(a.guideOffset||0))+(a.depth||0);
  const ground=a=>baseGround(a)+(a.cast.animal?(a.yieldOffset||0):0);
  const active=a=>stage().visible!==false&&!a.node?.hidden&&!a.cast.animal&&a.state!=='inside'&&(a.opacity??1)>.1;
  const insideVehicle=a=>[...vehicles.values()].some(box=>center(a)>box.left-half(a)-5&&center(a)<box.right+half(a)+5);
  // Only stop animals approaching an occupied bay. Distant vehicle activity is harmless.
  const animalPaused=a=>!!a&&!insideVehicle(a)&&[...vehicles.values()].some(box=>{
    const x=center(a),ahead=x+(a.direction||1)*8,width=half(a)+5;
    return Math.max(x,ahead)+width>=box.left&&Math.min(x,ahead)-width<=box.right;
  });
  const reservations=()=>rightOfWay==='interns'?priorityBoxes:[];
  const conflicts=(a,x,y)=>reservations().filter(box=>x+half(a)+6>box.left&&x-half(a)-6<box.right&&y+5>box.bottom&&y-5<box.top);
  function occupants(){return [...guests.entries()].filter(([id])=>id!=='interns'||rightOfWay!=='interns').flatMap(([,list])=>list);}
  function laneBusy(actor,lane,x,extra=0){
    return actors.some(other=>other!==actor&&active(other)&&
      ((other.guide??0)===lane||Math.abs((other.guideOffset??0)-lane*GUIDE_GAP)<GUIDE_GAP-1)&&
      Math.abs(center(other)-x)<half(actor)+half(other)+6+extra)||
      occupants().some(other=>(other.lane==null||other.lane===lane)&&Math.abs(other.x-x)<half(actor)+(other.halfWidth||11)+6+extra);
  }
  return {
    attach(list,getStage){actors=list;stage=getStage;list.filter(a=>!a.cast.animal).forEach((a,i)=>{a.guide=i%2;a.guideOffset=a.guide*GUIDE_GAP;});list.filter(a=>a.cast.animal).forEach(a=>{a.destination=a.direction>0?'right':'left';});},
    setRightOfWay(owner){rightOfWay=owner;},
    isPriorityActive:()=>rightOfWay==='interns',
    isAnimalPaused:animalPaused,
    beginFrame(dt){for(const a of actors){
      a.trafficBlocked=a.cast.animal&&animalPaused(a);
      if(a.cast.animal){
        if(!conflicts(a,center(a),baseGround(a)).length&&!conflicts(a,center(a)+(a.direction||1)*8,baseGround(a)).length)a.yieldTarget=0;
        const delta=(a.yieldTarget||0)-(a.yieldOffset||0);a.yieldOffset=(a.yieldOffset||0)+Math.sign(delta)*Math.min(Math.abs(delta),32*dt);
        continue;
      }
      a.guideCooldown=Math.max(0,(a.guideCooldown||0)-dt);const target=(a.guide||0)*GUIDE_GAP;
      const delta=target-(a.guideOffset||0);a.guideOffset=(a.guideOffset||0)+Math.sign(delta)*Math.min(Math.abs(delta),32*dt);
    }},
    move(actor,nextX,dt){
      if(actor.cast.animal&&animalPaused(actor)){actor.trafficBlocked=true;return actor.x;}
      const x=center(actor),delta=nextX-actor.x,next=x+delta;
      if(!delta)return nextX;
      const width=half(actor),step=Math.abs(delta),current=conflicts(actor,x,ground(actor));
      if(current.length||conflicts(actor,next,ground(actor)).length){
        const lane=actor.guide||0,alternate=1-lane;
        if(actor.cast.animal){
          if(!conflicts(actor,x,baseGround(actor)+16).length&&baseGround(actor)+16<stage().sidewalkBack-4){
            actor.yieldTarget=16;actor.trafficBlocked=true;return actor.x;
          }
        }else{
          const targetGround=stage().pedestrianBottom+6+lane*GUIDE_GAP+(actor.depth||0);
          if(Math.abs((actor.guideOffset||0)-lane*GUIDE_GAP)>.1&&!conflicts(actor,x,targetGround).length){actor.trafficBlocked=true;return actor.x;}
          const alternateGround=stage().pedestrianBottom+6+alternate*GUIDE_GAP+(actor.depth||0);
          if(!conflicts(actor,x,alternateGround).length&&!laneBusy(actor,alternate,x,6)){
            actor.guide=alternate;actor.guideCooldown=1.4;actor.trafficBlocked=true;return actor.x;
          }
        }
        if(current.length){
          const left=Math.min(...current.map(box=>box.left))-width-7,right=Math.max(...current.map(box=>box.right))+width+7;
          actor.priorityEscape=actor.priorityEscape||(x-left<=right-x?-1:1);actor.direction=actor.priorityEscape;
          return actor.x+actor.priorityEscape*Math.max(step,32*dt);
        }
        actor.trafficBlocked=true;return actor.x;
      }
      actor.priorityEscape=0;
      for(const box of vehicles.values()){
        const left=box.left-width-5,right=box.right+width+5;
        if(x>left&&x<right){const escape=x-left<=right-x?-1:1;actor.direction=escape;return actor.x+escape*step;}
        if(Math.max(x,next)>=left&&Math.min(x,next)<=right){actor.trafficBlocked=true;return actor.x;}
      }
      if(actor.cast.animal)return nextX;
      const overlappingGuest=occupants().find(g=>(g.lane==null||g.lane===(actor.guide||0))&&Math.abs(g.x-x)<width+(g.halfWidth||11)+4);
      if(overlappingGuest&&Math.abs(next-overlappingGuest.x)>Math.abs(x-overlappingGuest.x))return nextX;
      const lane=actor.guide||0;
      if(Math.abs((actor.guideOffset||0)-lane*GUIDE_GAP)>.1){actor.trafficBlocked=true;return actor.x;}
      if(laneBusy(actor,lane,next,8)){
        if(!actor.guideCooldown&&!laneBusy(actor,1-lane,x,12)&&!laneBusy(actor,1-lane,next,12)){actor.guide=1-lane;actor.guideCooldown=1.4;}
        actor.trafficBlocked=true;return actor.x;
      }
      return nextX;
    },
    canSpawn(actor,x,spawnGround){
      const c=x+actor.cast.width*stage().scale*actor.cast.scale/2,w=half(actor);
      const guideGround=stage().pedestrianBottom+6+(actor.guideOffset||0);
      const from=spawnGround??ground(actor),to=spawnGround==null?from:guideGround;
      const blocked=reservations().some(box=>c+w+6>box.left&&c-w-6<box.right&&Math.max(from,to)+5>box.bottom&&Math.min(from,to)-5<box.top);
      return !blocked&&![...vehicles.values()].some(b=>c+w+5>b.left&&c-w-5<b.right)&&!laneBusy(actor,actor.guide||0,c);
    },
    setVehicle(id,box){if(box)vehicles.set(id,box);else vehicles.delete(id);},
    setGuests(id,list){if(list?.length)guests.set(id,list);else guests.delete(id);if(id==='interns')priorityBoxes=(list||[]).map(g=>g.reserve||{left:g.x-(g.halfWidth||11),right:g.x+(g.halfWidth||11),bottom:g.ground-5,top:g.ground+5});},
    canGuestsMove(list){return rightOfWay==='interns'||!list.some(g=>actors.some(a=>active(a)&&Math.abs(center(a)-g.x)<half(a)+(g.halfWidth||11)+4&&Math.abs((stage().pedestrianBottom+6+(a.guideOffset||0))-g.ground)<11));},
    getStatus:()=>({guides:2,waiting:actors.filter(a=>a.trafficBlocked).length,vehicles:vehicles.size,rightOfWay,priority:rightOfWay==='interns',priorityRegions:reservations().length}),
    dispose(){vehicles.clear();guests.clear();actors=[];rightOfWay=null;priorityBoxes=[];}
  };
}
