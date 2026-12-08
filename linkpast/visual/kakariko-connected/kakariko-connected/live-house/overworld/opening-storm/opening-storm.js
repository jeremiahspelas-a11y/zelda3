/* Camera-wrapped GPU precipitation adapted from the approach documented in
   CK42BB/procedural-weather-threejs (MIT), for this game's WebGL 1 renderer.
   https://github.com/CK42BB/procedural-weather-threejs/blob/main/weather-shaders.md */
(function (root) {
 'use strict';
 const FLASH_FRAME=36, PERIOD=256, THUNDER_DELAY=.24, MAX_DROPS=1500;
 function stormBeat(clock, outdoors, reduced=false){
  const cycle=Math.floor((clock-FLASH_FRAME)/PERIOD);
  const age=clock-(cycle*PERIOD+FLASH_FRAME);
  const on=!!outdoors&&cycle>=0;
  // One broad lightning pulse, not a sequence of white frames.
  const level=on&&age<16?Math.max(0,Math.min(1,age/2,(16-age)/11)):0;
  const strength=level*(reduced?.12:1);
  return {on:!!outdoors,cycle,age,strength,bolt:reduced?0:strength,thunder:on&&age<12,
    delay:Math.max(0,THUNDER_DELAY-age/60)};
 }
 function makeSeeds(count=MAX_DROPS){
  const data=new Float32Array(count*8);
  let n=0x8373acd2;
  const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<count;i++){
   const x=rnd(),y=rnd(),z=rnd(),j=i*8;
   data.set([x,y,z,0,x,y,z,1],j);
  }
  return data;
 }
 const vertex=`
 attribute vec4 seedEnd;
 uniform vec3 eye,viewR,viewU,viewB;
 uniform vec2 lens;
 uniform float time,farPlane,flash,amount;
 varying float fade;
 varying float tip;
 void main(){
  vec3 seed=seedEnd.xyz;
  float f=fract(seed.x*53.181+seed.z*17.273);
  float speed=mix(6.2,10.6,f);
  float e=seedEnd.w;
  vec2 wind=vec2(1.65+.55*sin(time*1.17),.61+.2*sin(time*.72));
  float box=34.;
  vec2 h=mod(seed.xz*box+vec2(1.65,.61)*time+wind*.23-eye.xz+box*.5,box)-box*.5;
  float vertical=mod(seed.y*13.-speed*time-eye.y+4.,13.)-4.;
  vec3 d=vec3(h.x,vertical,h.y)+vec3(wind.x,-speed,wind.y)*(.022+.031*f)*e;
  float depth=-dot(d,viewB);
  float outer=1.-smoothstep(10.,16.5,length(h));
  float top=1.-smoothstep(7.4,8.9,vertical);
  float bottom=smoothstep(-4.,-3.1,vertical);
  fade=amount*outer*top*bottom*smoothstep(.52,1.74,depth)*mix(.16,.52,f)*mix(1.,1.65,flash);
  tip=e;
  gl_Position=vec4(dot(d,viewR)*lens.x,dot(d,viewU)*lens.y,
    depth*(farPlane+.06)/(farPlane-.06)-.12*farPlane/(farPlane-.06),depth);
 }`;
 const fragment=`
 precision mediump float;
 varying float fade;
 varying float tip;
 void main(){
  float a=fade*smoothstep(0.,.40,tip);
  if(a<.008)discard;
  gl_FragColor=vec4(.66,.77,.88,a);
 }`;
 function createRain(gl,compile,attrs,restore){
  const p=gl.createProgram();
  gl.attachShader(p,compile(gl.VERTEX_SHADER,vertex));
  gl.attachShader(p,compile(gl.FRAGMENT_SHADER,fragment));
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const loc=gl.getAttribLocation(p,'seedEnd'),buf=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,makeSeeds(),gl.STATIC_DRAW);
  const u=Object.fromEntries(['eye','viewR','viewU','viewB','lens','time','farPlane','flash','amount'].map(k=>[k,gl.getUniformLocation(p,k)]));
  return function drawRain({basis,eye,fx,fy,now,far,beat,reduced,viewWidth}){
   if(!beat.on||reduced)return 0;
   const count=viewWidth<720?1050:MAX_DROPS;
   const blend=gl.isEnabled(gl.BLEND), depth=gl.isEnabled(gl.DEPTH_TEST), mask=gl.getParameter(gl.DEPTH_WRITEMASK);
   const flags=[gl.BLEND_SRC_RGB,gl.BLEND_DST_RGB,gl.BLEND_SRC_ALPHA,gl.BLEND_DST_ALPHA].map(k=>gl.getParameter(k));
   // Same depth projection as the world pass, so the crest, trees, Link,
   // and roof cover the rain behind them. Drops never write scene depth.
   try{
    for(const [idx] of attrs)if(idx>=0)gl.disableVertexAttribArray(idx);
    gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,4,gl.FLOAT,false,0,0);
    gl.uniform3f(u.eye,eye.x,eye.y,eye.z);
    gl.uniform3fv(u.viewR,basis.right);gl.uniform3fv(u.viewU,basis.up);gl.uniform3fv(u.viewB,basis.back);
    gl.uniform2f(u.lens,fx,fy);
    gl.uniform1f(u.time,now*.001);gl.uniform1f(u.farPlane,far);gl.uniform1f(u.flash,beat.strength);gl.uniform1f(u.amount,1);
    gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.LINES,0,count*2);
    return count;
   }finally{
    gl.disableVertexAttribArray(loc);gl.depthMask(mask);gl.blendFuncSeparate(...flags);
    if(!blend)gl.disable(gl.BLEND);
    if(!depth)gl.disable(gl.DEPTH_TEST);
    restore();
   }
  };
 }
 root.LightWorldStorm=Object.freeze({stormBeat,makeSeeds,createRain});
})(globalThis);
