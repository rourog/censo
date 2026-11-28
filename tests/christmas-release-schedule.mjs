import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

globalThis.window={CensoBuild:{version:'release-schedule-test'}};
globalThis.document={body:{dataset:{censoChannel:'production'}}};
const preferences=new Map();
globalThis.localStorage={getItem:key=>preferences.get(key)??null};
globalThis.sessionStorage={getItem:()=> 'christmas'};
const {getSeasonalConfiguration}=await import('../modules/themes/registry.js');
const {getPreviewSeason}=await import('../modules/themes/preferences.js?v=release-schedule-test');
assert.equal(getPreviewSeason(),'auto','Production ignores a Christmas preview left by beta on the same origin');
for(const [timestamp,expected] of [
 ['2026-11-28T18:00:00Z','november'],
 ['2026-12-01T05:59:59Z','november'],
 ['2026-12-01T06:00:00Z','christmas'],
 ['2026-12-15T18:00:00Z','christmas'],
 ['2027-01-01T05:59:59Z','christmas'],
 ['2027-01-01T06:00:00Z',null]
])assert.equal(getSeasonalConfiguration(new Date(timestamp))?.id??null,expected,timestamp);
preferences.set('censo-seasonal-decorations','off');
assert.equal(getSeasonalConfiguration(new Date('2026-12-15T18:00:00Z')),null,'Honor the user decoration switch');
preferences.clear();
const engine=readFileSync(new URL('../modules/themes/engine.js',import.meta.url),'utf8');
assert.match(engine,/setInterval\(.*sync\(\).*60000/,'Open sessions re-evaluate the season every minute');
assert.match(engine,/addEventListener\('visibilitychange',onVisible\)/);
assert.match(engine,/addEventListener\('focus',onVisible\)/);

// Exercise the real production updater with a fake clock and DOM.
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const start=html.indexOf('let lastInteraction = Date.now();');
const end=html.indexOf("window.addEventListener('focus',visibilityCheck);",start)+"window.addEventListener('focus',visibilityCheck);".length;
assert.ok(start>0&&end>start);
let now=0,editing=false,modal=false,hidden=false;
const events={},timers=[],reloads=[];
const node=()=>({style:{},append(){},setAttribute(){},addEventListener(){}});
const doc={baseURI:'https://rourog.github.io/censo/',body:{appendChild(){}},get hidden(){return hidden;},
 get activeElement(){return editing?{matches:()=>true}:null;},
 createElement:node,querySelector:()=>null,querySelectorAll:()=>modal?[{id:'editor'}]:[],
 addEventListener(type,fn){events['doc:'+type]=fn;}};
vm.runInNewContext(`const build='old-build'; ${html.slice(start,end)}`,{
 Date:{now:()=>now},URL,console,document:doc,
 location:{href:'https://rourog.github.io/censo/',replace:url=>reloads.push(url)},
 window:{addEventListener(type,fn){events['window:'+type]=fn;}},
 setInterval:fn=>timers.push(fn),getComputedStyle:()=>({display:'flex'}),
 fetch:async()=>({ok:true,json:async()=>({build:'december-release',displayVersion:'3.34'})})
});
await events['window:focus']();await new Promise(resolve=>setImmediate(resolve));
now=89999;timers[0]();assert.equal(reloads.length,0);
now=90000;editing=true;timers[0]();assert.equal(reloads.length,0,'Never reload an active editor');
editing=false;modal=true;timers[0]();assert.equal(reloads.length,0,'Never reload with an open modal');
modal=false;hidden=true;timers[0]();assert.equal(reloads.length,0,'Wait for a visible tab');
hidden=false;events['doc:pointerdown']();now+=89999;timers[0]();assert.equal(reloads.length,0,'Recent interaction postpones updates');
now++;timers[0]();assert.equal(reloads.length,1);
assert.equal(new URL(reloads[0]).searchParams.get('build'),'december-release');
console.log('OK: production calendar, no preview leak, full December, automatic polling and safe automatic update.');

