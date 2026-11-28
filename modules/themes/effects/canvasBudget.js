/* Decorative canvases keep CSS coordinates while bounding their backing-store cost. */
export function getCanvasResolution(width,height,{dpr=1,maxDpr=1.35,maxPixels=1920*540}={}){
  width=Math.max(1,width);height=Math.max(1,height);
  const scale=Math.min(dpr||1,maxDpr,Math.sqrt(maxPixels/(width*height)),4096/Math.max(width,height));
  const pixelWidth=Math.max(1,Math.floor(width*scale));
  const pixelHeight=Math.max(1,Math.floor(height*scale));
  return {width:pixelWidth,height:pixelHeight,scaleX:pixelWidth/width,scaleY:pixelHeight/height};
}
