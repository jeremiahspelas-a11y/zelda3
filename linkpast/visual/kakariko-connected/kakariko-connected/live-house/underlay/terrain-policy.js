// One Light World address space. Authored chunks win over provisional raster
// terrain; every other logical chunk uses the same complete original image.
function terrainUnderlayPolicy(meta) {
 const authored = new Set([
  ...meta.legacy, 19, // Sanctuary elevation and the released village modules.
  ...(meta.cave?.mouths ?? []).map(m=>m.screen),
  ...(meta.waterfall?.screens ?? []),
  ...(meta.terrace?.screens ?? []), ...(meta.masonry?.screens ?? []),
  ...(meta.bridge?.screens ?? []),
  meta.eastExpansion?.bridge.screen, meta.eastExpansion?.mounds.screen,
  meta.eastRoutes?.stone.screen, meta.eastGarden?.screen, meta.eastPocket?.screen,
 ].filter(Number.isInteger));
 const fallback=id=>Number.isInteger(id)&&id>=0&&id<64&&!authored.has(id);
 // Only blend into authored terrain. Between two sprite chunks the same
 // world UV runs right through their shared edge without any fade.
 function edges(id){
  const col=id%8;
  return [col>0&&authored.has(id-1),col<7&&authored.has(id+1),
          id>=8&&authored.has(id-8),id<56&&authored.has(id+8)].map(Number);
 }
 function corners(id){
  const col=id%8;
  return [id>=8&&col>0&&authored.has(id-9),id>=8&&col<7&&authored.has(id-7),
          id<56&&col>0&&authored.has(id+7),id<56&&col<7&&authored.has(id+9)].map(Number);
 }
 return {fallback,edges,corners,authored};
}
