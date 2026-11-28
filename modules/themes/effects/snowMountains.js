import {ROAD_HEIGHT,SIDEWALK_HEIGHT,HOSPITAL_SCALE,SNOW_LAYERS} from './christmasStageLayout.js?v=3.88.0';
/* Three opaque stationary sinusoidal snow bands with phase offsets.
 * All three bands share one rear SVG; the hospital and road render above them.
 * No per-frame work or clinical data.
 */
const SVG_NS='http://www.w3.org/2000/svg';
function sinePath({width=1200,height=240,base,amplitude,cycles,phase}){
  const points=[];
  for(let x=0;x<=width;x+=12){
    const y=base+Math.sin((x/width)*cycles*Math.PI*2+phase)*amplitude;
    points.push((x===0?'M':'L')+x+' '+y.toFixed(2));
  }
  return points.join(' ')+' L'+width+' '+height+' L0 '+height+' Z';
}
export function createSnowMountains(host){
  if(!host)return {dispose(){},getStatus:()=>({layers:0})};
  const wrapper=document.createElement('div');
  wrapper.className='christmas-snow-mountains';
  wrapper.setAttribute('aria-hidden','true');
  const svg=document.createElementNS(SVG_NS,'svg');
  svg.setAttribute('viewBox','0 0 1200 240');
  svg.setAttribute('preserveAspectRatio','none');
  // All bands start at the upper road edge; the highest crest stays at the hospital roof.
  // Match the shared hospital-width formula without resize handlers or sprite scaling.
  svg.style.top='auto';svg.style.bottom=ROAD_HEIGHT+'px';
  svg.style.height='calc(('+SIDEWALK_HEIGHT+'px + min(720px, 48vw, calc(52vw - 108px)) * '+HOSPITAL_SCALE+' * 91 / 720) * 4 / 3)';
  svg.setAttribute('focusable','false');
  svg.setAttribute('aria-hidden','true');
  const villageHost=document.createElement('div');villageHost.className='christmas-village';
  const layers=SNOW_LAYERS;
  for(const layer of layers){
    const path=document.createElementNS(SVG_NS,'path');
    path.setAttribute('d',sinePath(layer));
    path.setAttribute('fill',layer.fill);
    path.setAttribute('fill-opacity','1');
    svg.append(path);
  }
  wrapper.append(svg,villageHost);
  host.append(wrapper);
  return {
    villageHost,
    getStatus:()=>({layers:layers.length,animated:false,shape:'sinusoidal'}),
    dispose(){wrapper.remove();}
  };
}
