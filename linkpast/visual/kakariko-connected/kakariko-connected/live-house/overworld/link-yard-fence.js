// Screen 44. Each [x,z] is the original post sprite's local 8px origin;
// the shared stamp pivot [4,13] puts the stake at its ground contact.
const LINK_YARD_FENCE={
 posts:[[48,256],[64,256],[72,248],[80,240],[88,232],[96,224],[104,216],[112,208],[112,192],[112,176]],
 // Only the lower horizontal gap contains the wide connecting rail sprite.
 rails:[[[48,256],[64,256]]],
 postStyle:{radius:.181,palette:[[99,82,49],[140,115,74],[165,140,99]]}
};
const linkYardFenceCells=new Set([...LINK_YARD_FENCE.posts,[56,256]]
 .flatMap(([x,z])=>[0,1].map(d=>(320+z/8+d)*512+256+x/8)));
function linkYardFenceOwns(i,j,k){return k===0x27&&linkYardFenceCells.has(j*512+i);}
