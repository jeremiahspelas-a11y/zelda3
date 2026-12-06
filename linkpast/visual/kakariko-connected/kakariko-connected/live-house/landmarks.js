  if(s.type==='area'){
   const color=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
   const tri=(q,n,c,k=0)=>{for(const p of q)v.push(...p,...c,k,...n);};
   // Native canopy pattern matched against the original area art; root and canopy are grouped.
   for(const [i,j] of OUTDOOR_FORMS.forests[s.id]??[]){
    const x=s.ox+i,z=s.oz+j,y=areaHeight(s,x,z),f=.87+.21*Math.abs(Math.sin(i*11+j*5));
    // Collision remains the original tile footprint; never add trunks to a clear lane.
    if(!hard(tile(s,x,z-.35),false))continue;
    box(x-.20,z-.58,.40,.40,1.35*f,color('#66503a'),y);
    const rings=[[.76,.56,-.40],[1.31,1.17,-.65],[2.06,1.40,-.80],[2.70,1.14,-.86],[3.14,.58,-.83],[3.29,.04,-.79]];
    const shade=['#294732','#345d3b','#427647','#518551','#5b8b4e'];
    for(let h=1;h<rings.length;h++)for(let j=0;j<8;j++){
     const g=(j+.5)*Math.PI/4,k=(j+1.5)*Math.PI/4;
     const p=(a,t)=>[x+Math.cos(a)*t[1]*f,y+t[0]*f,z+(Math.sin(a)*t[1]+t[2])*f];
     const b=(g+k)*.5,ny=(rings[h-1][1]-rings[h][1])*.9,nn=Math.hypot(1,ny);
     put([p(g,rings[h-1]),p(g,rings[h]),p(k,rings[h]),p(k,rings[h-1])],[Math.cos(b)/nn,ny/nn,Math.sin(b)/nn],color(shade[h-1]),0);
    }
   }
   for(const [l,t,r,b,style,doorX] of OUTDOOR_FORMS.houses[s.id]??[]){
    const x=s.ox+l,z=s.oz+t,u=s.ox+r,w=s.oz+b,door=s.ox+doorX;
    const gy=areaHeight(s,(x+u)/2,(z+w)/2),e=gy+1.68,ridge=gy+2.83,center=(z+w)*.5;
    const wall=color('#c7ab76'),stone=color('#a89470'),beam=color('#70513a'),roof=color(style?'#8c7249':'#9b553c'),dark=color(style?'#6c563d':'#713d31');
    box(x,z,u-x,w-z,.23,stone,gy);
    box(x,z,u-x,w-z,1.45,wall,gy+.22);
    for(const X of [x+.03,u-.13])box(X,w-.086,.102,.115,1.65,beam,gy);
    box(x,w-.092,u-x,.13,.10,beam,gy+1.52);
    box(door-.42,w-.030,.84,.068,1.30,beam,gy);
    box(door-.35,w+.034,.70,.041,1.18,color('#4c3929'),gy);
    box(door-.395,w+.04,.79,.16,.08,stone,gy);
    // Ridge aligned between the two adjacent Angry Bros roof halves.
    const ox=x-(s.id===41&&l===0?0:.21),ou=u+(s.id===40?0:.21);
    put([[ox,e,z-.25],[ox,ridge,center],[ou,ridge,center],[ou,e,z-.25]],[0,.82,-.58],dark,3);
    put([[ox,ridge,center],[ox,e,w+.22],[ou,e,w+.22],[ou,ridge,center]],[0,.81,.586],roof,3);
    tri([[x,e,z],[x,e,w],[x,ridge,center]],[-1,0,0],wall,0);
    tri([[u,e,w],[u,e,z],[u,ridge,center]],[1,0,0],wall,0);
    for(let j=1;j<=5;j++){
     const f=j/6,Z=center+(w+.22-center)*f,Y=ridge+(e-ridge)*f+.012;
     put([[ox,Y,Z],[ox,Y+.017,Z+.022],[ou,Y+.017,Z+.022],[ou,Y,Z]],[0,.81,.58],dark,0);
    }
    box(ox,center-.04,ou-ox,.08,.09,dark,ridge-.023);
    for(const X of [x+.67,u-1.16])if(Math.abs(X+.23-door)>.96){
     box(X,w+.014,.52,.08,.52,beam,gy+.73);
     box(X+.065,w+.096,.392,.014,.392,color('#626e67'),gy+.79);
     box(X+.235,w+.111,.038,.014,.39,beam,gy+.79);
    }
   }
  }
  if(s.type==='area'){
   // End unfinished borders as low ground and a wooded rock cut, not a floating rectangular tile.
   // Skip edges with real playable terrain: the two screens themselves meet on those edges.
   const rim=(side)=>{
    const dx=side==='e'?1:side==='w'?-1:0,dz=side==='s'?1:side==='n'?-1:0;
    const bx=s.ox+(dx>0?32:0),bz=s.oz+(dz>0?32:0);
    const pos=(u,d)=>[bx+(dx?dx*d:u),bz+(dz?dz*d:u)];
    if(owner(...pos(16,.28))!==-1)return;
    const ground=[.24,.32,.19],rock=[.38,.32,.24],dirt=[.32,.29,.20];
    const S=24;
    const bands=[[-.055,-.01],[0,-.23],[.43,-1.18],[2.1,-2.14],[5.6,-2.43],[12,-3.25],[25,-4.4]];
    function out(i,j){
     const u=i*32/S,[dep,Y]=bands[j],rand=Math.sin(i*12.157+s.id*3+dx*12+dz*21);
     const [x,z]=pos(u,dep+(j>1?rand*.29*Math.min(3,j):0));
     const [eX,eZ]=pos(u,0);
     return [x,areaHeight(s,eX,eZ)+Y+(j>1?rand*.2:0),z];
    }
    for(let i=0;i<S;i++)for(let j=0;j+1<bands.length;j++){
     const [a,b,c,d]=[out(i,j),out(i+1,j),out(i+1,j+1),out(i,j+1)];
     const dy=(bands[j][1]-bands[j+1][1])*.8, N=Math.hypot(1,dy);
     const col=(j===1?rock:j<4?dirt:ground).map(v=>v*(.90+.10*Math.cos(i*18+j*3)));
     put([a,b,c,d],[-dx*dy/N,1/N,-dz*dy/N],col,j<3?4:0);
    }
   };
   ['n','e','s','w'].forEach(rim);
  }
