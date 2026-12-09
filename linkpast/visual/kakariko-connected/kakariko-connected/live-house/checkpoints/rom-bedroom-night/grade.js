/* ROM room $104: blue-black boards, violet trim, cool quilt highlights.
   Work in display sRGB. All 3D materials, including Link, keep their detail. */
(() => {
 const BLUE=[
  .137,.029,.019,0,.003,
  .036,.085,.020,0,0,
  .092,.172,.438,0,.048,
  0,0,0,1,0
 ];
 const DIM=[
  .508,.069,.028,0,0,
  .038,.515,.028,0,0,
  .034,.071,.503,0,0,
  0,0,0,1,0
 ];
 const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
 function profile(stage,prop=0,flash=0){
  // The cartridge's blue wash subsides as Link wakes, before Uncle's cue.
  // Do not make the awake interior as bright as a daytime walk-through.
  const t=stage==='wake'?clamp(prop):['begin','establish','zelda'].includes(stage)?0:1;
  const step=Math.round(t*48)/48;
  const values=BLUE.map((v,i)=>+(v+(DIM[i]-v)*step).toFixed(5));
  return {values,flash:1+clamp(flash,0,.095)*.9,
   phase:step===0?'telepathy':step===1?'awake':'waking'};
 }
 function sample(rgb,state){
  const input=[...rgb,1];
  return [0,5,10].map(i=>clamp((input[0]*state.values[i]+input[1]*state.values[i+1]+
   input[2]*state.values[i+2]+state.values[i+4])*state.flash));
 }
 globalThis.ZeldaBedroomGrade={profile,sample};
})();
