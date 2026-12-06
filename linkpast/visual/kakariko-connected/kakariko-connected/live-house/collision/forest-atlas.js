  const treesBtn=H(controls,'button','','Trees: off','atlas-forest');
  treesBtn.type='button';treesBtn.setAttribute('aria-pressed','false');
  const forestSummary=H(spriteAtlas,'p','atlas-forest-summary','');
  forestSummary.hidden=true;
  const forestLayer=E('g',{class:'atlas-forest-layer','aria-hidden':'true'});
  for(const [id,x,z,kind] of NATIVE_FOREST.trees){
   const [cx,cy]=atlasPoint(x,z);
   const mark=document.createElementNS(svgNS,'circle');
   for(const [k,v] of Object.entries({cx,cy,r:kind==='oak'?5:6,'data-family':kind}))mark.setAttribute(k,v);
   forestLayer.append(mark);
  }
  treesBtn.onclick=()=>{
   const on=frame.classList.toggle('show-native-forest');
   treesBtn.textContent='Trees: '+(on?'on':'off');treesBtn.setAttribute('aria-pressed',String(on));
   forestSummary.hidden=!on;
   forestSummary.textContent=NATIVE_FOREST.trees.length+' original positions · '+NATIVE_FOREST.types.oak+' large green, '+NATIVE_FOREST.types.cherry+' flowering, '+NATIVE_FOREST.types.sapling+' small green. Markers show where trunks meet the ground.';
  };
