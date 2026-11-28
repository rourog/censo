import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Supply the external effect factories without loading the application's remote dependencies.
const source=readFileSync(new URL('../modules/effectsModule.js',import.meta.url),'utf8');
let created=0,destroyed=0;const synced=[],classes=new Set();
globalThis.__plexusFactory=()=>{created++;return {destroy(){destroyed++;},syncPatients(patients){synced.push(patients);}};};
const moduleSource='const createPlexusController=globalThis.__plexusFactory;\n'+source.slice(source.indexOf('export function createEffectsModule'));
const {createEffectsModule}=await import('data:text/javascript;base64,'+Buffer.from(moduleSource).toString('base64'));
globalThis.document={body:{classList:{contains:name=>classes.has(name)}},getElementById:()=>({})};
const patients=[{fila:'test-1'}];
const app={utils:{vibrar(){}},state:{pacientesGlobal:patients,isFetchingData:false}};
const effects=createEffectsModule(app);
effects.initPlexus();effects.initPlexus();assert.equal(created,1);
classes.add('christmas-theme');effects.suspendPlexus();effects.suspendPlexus();assert.equal(destroyed,1);
effects.initPlexus();assert.equal(created,1,'Christmas must not start a hidden animation');
const latest=[{fila:'test-2'}];effects.syncPlexusPatients(latest);
classes.delete('christmas-theme');effects.initPlexus();
assert.equal(created,2);assert.equal(synced.at(-1),latest,'Leaving Christmas restores the latest patient snapshot');
effects.suspendPlexus();classes.add('november-theme');effects.initPlexus();assert.equal(created,2);
delete globalThis.__plexusFactory;
console.log('OK: hidden Christmas plexus stops once, stays stopped and restores the latest snapshot on exit.');
