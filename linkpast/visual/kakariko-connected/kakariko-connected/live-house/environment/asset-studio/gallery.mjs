// The gallery is generated from the same registry as the interactive viewer.
// It never downloads meshes until a model is chosen.
const groups=[
 ['architecture','Entrances and mechanisms',['door','sanctuary','palace','watergate','sluice']],
 ['landscape','Trees, plants and fences',['tree','bush','fence']],
 ['stones','Stone props',['small','large','pile']],
];
const detail={
 door:'Satin timber, pinned hinges, and a pattern wrapped over the crown.',
 sanctuary:'Rose stone, blue fanlight, gilded crest, and two swinging leaves.',
 palace:'One reusable heraldic doorway for four Castle entrances.',
 watergate:'Full causeway, six carved roof medallions, and rounded mint stone.',
 sluice:'Two relief plates slide sideways into masonry pockets.',
 tree:'Eight radial roots and a rounded canopy.',
 bush:'Layered leaves in the two original greens.',
 fence:'Thick round stakes and a single timber rail.',
 small:'Rounded, liftable single stone.',
 large:'A larger rounded stone with a low profile.',
 pile:'The original clustered stone layout.',
};
const label=(s)=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function gallery(index){
 if(new Set(groups.flatMap(g=>g[2])).size!==Object.keys(index).length)throw Error('Every studio asset needs exactly one gallery card');
 return groups.map(([slug,name,ids])=>`<section id="${slug}" class="section"><h2>${name}</h2><ul class="cards">${ids.map(id=>{
  const a=index[id];
  if(!a)throw Error('Missing studio asset: '+id);
  const thumb=id+'-'+(a.hasTrial?'trial':'base')+(a.onlyStudy||id==='door'?'-wood':'')+'-orbit.png';
  return `<li class="card"><a href="./?asset=${id}&amp;view=orbit" aria-label="Open ${label(a.name)} in 3D"><img loading="${id==='watergate'?'eager':'lazy'}" src="${thumb}" alt=""><span class="role">${a.hasTrial?'Studio study':'Existing 3D prop'}</span><strong>${label(a.name)}</strong><span class="summary">${label(detail[id])}</span></a></li>`;
 }).join('')}</ul></section>`).join('\n');
}
