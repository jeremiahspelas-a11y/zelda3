// One startup decision shared by default, saved links, HUD, terrain and gameplay.
function romWorldLaunch(query){
 const play=query.get('play'),start=query.get('start');
 const old=['lab','trail','house','shore','canopy'].some(k=>query.has(k));
 const world=play==='light-world'||play==='world-atlas'||(!play&&(!old||!!start));
 const screen=query.has('screen');
 const place=start??(world&&!screen&&!old?(play==='world-atlas'?'world-atlas':'prologue'):null);
 const whole=world&&(place==='world-atlas'||place==='prologue');
 return {play:world?'light-world':play,start:place,whole};
}
