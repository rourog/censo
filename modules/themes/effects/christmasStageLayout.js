/* Shared viewport geometry. Patient count affects visibility, never sprite scale. */
export const HOSPITAL_RATIO=720/115;
export const HOSPITAL_SCALE=1.25;
export const CHARACTER_SCALE=.65;
export const TREE_SCALE=.8;
export const ROAD_HEIGHT=44;
export const ROAD_SNOW_OVERLAP=4;
export const SIDEWALK_HEIGHT=40;
export const PEDESTRIAN_BOTTOM=ROAD_HEIGHT+4;
export const VEHICLE_BOTTOM=4;
export const VEHICLE_SIZE=1.10;
export const VEHICLE_STREET_SCALE=1.25;
export const VEHICLE_PARKED_SCALE=1.10;
export const SNOW_LAYERS=Object.freeze([
  {base:104,amplitude:44,cycles:2.1,phase:.25,fill:'#8dbbdc'},
  {base:139,amplitude:35,cycles:2.1,phase:1.05,fill:'#bfdef4'},
  {base:174,amplitude:26,cycles:2.1,phase:1.88,fill:'#f8fcff'}
]);
export function getVehicleStreetBounds(viewportWidth,spriteWidth){
  const margin=spriteWidth*(VEHICLE_STREET_SCALE-1)/2;
  return {left:-spriteWidth-margin,right:viewportWidth+margin};
}
// Use the final 650 ms to ease into the raised parking plane, then reverse on exit.
export function getVehicleParkingPose(elapsed,departureElapsed,geometry){
  const t=Math.max(0,Math.min(1,departureElapsed==null?(elapsed-2350)/650:1-departureElapsed/650));
  const depth=t*t*(3-2*t);
  return {front:elapsed>=2350&&(departureElapsed==null||departureElapsed<650),depth,scale:VEHICLE_STREET_SCALE+(VEHICLE_PARKED_SCALE-VEHICLE_STREET_SCALE)*depth,lift:(geometry.parkingBottom-geometry.vehicleBottom)*depth};
}
export function getChristmasStageLayout(width){
  const hospitalWidth=Math.min(720,width*.48,width*.52-108)*HOSPITAL_SCALE;
  const hospitalLeft=(width-hospitalWidth)/2,hospitalRight=hospitalLeft+hospitalWidth;
  // Keep the building's 24 transparent pavement rows over the new independent sidewalk.
  const sidewalkBack=ROAD_HEIGHT+SIDEWALK_HEIGHT;
  const hospitalBottom=sidewalkBack-hospitalWidth*24/720;
  const parkingZone={left:Math.max(0,hospitalLeft-16),right:Math.min(width,hospitalLeft+hospitalWidth*.25+24)};
  const treeWidth=136*TREE_SCALE,snowmanWidth=96*CHARACTER_SCALE*1.4,gap=20;
  const treeCenter=Math.max(treeWidth/2+20,Math.min(width*.18,parkingZone.left-165,hospitalLeft-gap-treeWidth/2));
  const snowmanCenter=Math.max(width*.78,hospitalRight+gap+snowmanWidth/2);
  const snowmanGround=sidewalkBack;
  return {roadHeight:ROAD_HEIGHT,roadSnowOverlap:ROAD_SNOW_OVERLAP,sidewalkHeight:SIDEWALK_HEIGHT,sidewalkBack,pedestrianBottom:PEDESTRIAN_BOTTOM,vehicleBottom:VEHICLE_BOTTOM,parkingBottom:ROAD_HEIGHT+ROAD_SNOW_OVERLAP+6,hospitalBottom,hospitalWidth,hospitalHeight:hospitalWidth/HOSPITAL_RATIO,hospitalLeft,hospitalRight,
    parkingZone,treeCenter,treeLeft:treeCenter-treeWidth/2,treeRight:treeCenter+treeWidth/2,
    snowmanGround,snowmanLeft:snowmanCenter-snowmanWidth/2,snowmanRight:snowmanCenter+snowmanWidth/2};
}
