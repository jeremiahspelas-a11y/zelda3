// One startup decision shared by default, saved links, HUD, terrain and gameplay.
function romWorldLaunch(query){
 const play=query.get('play'),start=query.get('start');
 const old=['lab','trail','house','shore','canopy'].some(k=>query.has(k));
 const world=play==='light-world'||play==='world-atlas'||(!play&&(!old||!!start));
 const screen=query.has('screen')||false;
 const whole=world&&(start==='world-atlas'||(!start&&!screen&&!old));
 return {play:world?'light-world':play,start:start??(whole?'world-atlas':null),whole};
}
