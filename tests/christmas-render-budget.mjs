import assert from 'node:assert/strict';
import {getCanvasResolution} from '../modules/themes/effects/canvasBudget.js';
import {createSnowfall} from '../modules/themes/effects/snowfall.js';

for(const [width,height] of [[1920,324],[3840,648],[7680,1296],[1920,1080],[3840,2160]]){
  for(const dpr of [1,1.25,1.5,2,3]){
    const size=getCanvasResolution(width,height,{dpr});
    assert.ok(size.width*size.height<=1920*540,'Snow raster stays within budget at every DPI');
    assert.ok(Math.abs(size.width/size.scaleX-width)<1e-8,'CSS horizontal geometry is preserved');
    assert.ok(Math.abs(size.height/size.scaleY-height)<1e-8,'CSS vertical geometry is preserved');
    const fireworks=getCanvasResolution(width,height,{dpr,maxDpr:1.4,maxPixels:1920*1080});
    assert.ok(fireworks.width*fireworks.height<=1920*1080,'Fireworks stay within the full-HD budget');
  }
}
assert.equal(getCanvasResolution(1920,324).width,1920,'1080p at native DPI keeps its resolution');

let next=0,resize,mutation,motion,clears=0,fills=0;
const frames=new Map(),events={},classes=new Set(['christmas-theme']);
const reduced={matches:false,addEventListener(_,fn){motion=fn;},removeEventListener(){motion=null;}};
globalThis.matchMedia=()=>reduced;
globalThis.devicePixelRatio=2;
globalThis.requestAnimationFrame=fn=>{frames.set(++next,fn);return next;};
globalThis.cancelAnimationFrame=id=>frames.delete(id);
globalThis.ResizeObserver=class {constructor(fn){resize=fn;}observe(){}disconnect(){resize=null;}};
globalThis.MutationObserver=class {constructor(fn){mutation=fn;}observe(){}disconnect(){mutation=null;}};
const ctx={setTransform(){},clearRect(){clears++;},beginPath(){},arc(){},fill(){fills++;}};
const canvas={style:{},setAttribute(){},getContext:()=>ctx,remove(){this.removed=true;}};
globalThis.document={hidden:false,body:{classList:{contains:name=>classes.has(name)}},createElement:()=>canvas,
  addEventListener(name,fn){events[name]=fn;},removeEventListener(name){delete events[name];}};
let box={width:3840,height:648};
const host={appendChild(){},getBoundingClientRect:()=>box};
const snow=createSnowfall(host);
const advance=now=>{const callbacks=[...frames.values()];frames.clear();callbacks.forEach(fn=>fn(now));};
assert.equal(frames.size,1);
assert.ok(snow.getStatus().pixels<=1920*540);
assert.equal(snow.getStatus().count,240);
advance(100);assert.ok(fills>0);
let before=fills;advance(110);assert.equal(fills,before,'Snow does not redraw on every display refresh');
advance(134);assert.ok(fills>before);
document.hidden=true;events.visibilitychange();assert.equal(frames.size,0);
const pausedClears=clears;advance(500);assert.equal(clears,pausedClears,'Hidden snow does no per-frame work');
document.hidden=false;events.visibilitychange();assert.equal(frames.size,1);
classes.add('effect-none');mutation();assert.equal(frames.size,0);
classes.delete('effect-none');mutation();assert.equal(frames.size,1);
reduced.matches=true;motion();assert.equal(frames.size,0);
reduced.matches=false;motion();assert.equal(frames.size,1);
box={width:0,height:0};resize();assert.equal(frames.size,0,'A collapsed host stops animating');
box={width:1920,height:324};resize();assert.equal(frames.size,1);
assert.equal(canvas.style.width,'1920px');
classes.delete('christmas-theme');mutation();assert.equal(frames.size,0);
classes.add('christmas-theme');mutation();assert.equal(frames.size,1,'Theme can resume without duplicate loops');
snow.dispose();assert.equal(frames.size,0);assert.equal(resize,null);assert.equal(mutation,null);
assert.equal(motion,null);assert.deepEqual(events,{});assert.equal(canvas.removed,true);
console.log('OK: 1080p/4K/8K raster budgets, CSS geometry, cadence, pause/resume, collapsed hosts and cleanup.');
