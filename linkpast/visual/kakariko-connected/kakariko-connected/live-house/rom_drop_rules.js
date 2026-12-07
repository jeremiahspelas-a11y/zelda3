// Run exactly the 8-bit opcodes at $8DBA71 from the supplied ROM. We emulate
// the two hardware reads with a browser-clock SNES dot counter; this is a
// subsystem port, not a full 65C816/SNES emulator or original global RNG state.
function romDropRng(code){
 let state=0,carry=0;
 return function run(frame,h,initial=carry){
  let a=0,pc=0,c=initial&1;
  function read(addr){
   switch(addr){case 0x2137:return 0;case 0x213c:return h&255;case 0x1a:return frame&255;case 0xfa1:return state;default:throw Error('Unexpected RNG register');}
  }
  while(pc<code.length){
   const op=code[pc++];
   if(op===0x6b){carry=c;return a;}
   const low=code[pc++],addr=op===0x65?low:low+256*code[pc++];
   if(op===0xad)a=read(addr);
   else if(op===0x65||op===0x6d){const n=a+read(addr)+c; a=n&255;c=n>255?1:0;}
   else if(op===0x8d&&addr===0xfa1)state=a;
   else throw Error('Unexpected ROM RNG opcode');
  }
  throw Error('RNG did not return');
 };
}
function romDropClock(ms){
 const ticks=Math.floor(ms*21477.272);
 return [(Math.floor(ticks/357366))&255,(Math.floor((ticks%1364)/4))&255];
}
function makeRomDropRules(spec){
 const values=new Map(spec.entries),random=romDropRng(spec.rng);
 const at=(u,v)=>u<0||u>=4096||v<0||v>=4096?0:(values.get(Math.floor(u/16)+256*Math.floor(v/16))??0);
 function reveal(u,v,ms){
  let key=at(u,v);
  if(key>=128)return null; // stairs, holes and warps need their own traversable geometry
  if(random(...romDropClock(ms))&spec.noneMask)return null;
  if(!key)return null;
  if(key===4)key=spec.rollFirst+(random(...romDropClock(ms+.006),1)&spec.rollMask);
  const sprite=spec.sprites[key-1];
  return sprite?{key,sprite,hop:spec.hop[key-1]}:null;
 }
 return {at,reveal};
}
