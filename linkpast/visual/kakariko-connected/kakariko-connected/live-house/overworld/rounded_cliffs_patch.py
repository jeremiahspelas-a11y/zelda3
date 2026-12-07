from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'const LINK_HILL_CLIFF=' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:120],s.count(a))
        s=s.replace(a,b,1)
    one("const LINK_SOUTH_MESA=", (HERE/'rounded-cliffs.js').read_text()+'\nconst LINK_SOUTH_MESA=')
    one(" const P=s.points.map(([x,z])=>[s.x+x/16,s.z+z/16]),eps=1e-7;",
        """ const P=roundCliffRim(s.points.map(([x,z])=>[s.x+x/16,s.z+z/16]),s),eps=1e-7;
 const liftAt=(x,z)=>cliffLift(s,x,z);""")
    one(" return {a,b,dx,dz,l,n:[dz/l,0,-dx/l],side:",
        " return {a,b,dx,dz,l,k,n:[dz/l,0,-dx/l],side:")
    one(" const grade=(x,z,y)=>inside(x,z)&&y!=null?y+s.rise:y;",
        " const grade=(x,z,y)=>inside(x,z)&&y!=null?y+liftAt(x,z):y;")
    one("   const upper=inside(...at),lift=upper?s.rise:0;\n   const q=p.map(([x,z])=>[x,(base(x,z)??0)+lift,z]);",
        "   const upper=inside(...at);\n   const q=p.map(([x,z])=>[x,(base(x,z)??0)+(upper?liftAt(x,z):0),z]);")
    one("  const bands=[0,.13,.58,1],colors=[[.46,.355,.218],[.57,.45,.285],[.61,.49,.326]];",
        """  const bands=CLIFF_FACE_COURSES,scope=s.sheer?.63:1;
  const atNode=k=>{
   const a=edges[(k+edges.length-1)%edges.length].n,b=edges[k%edges.length].n;
   const x=a[0]+b[0],z=a[2]+b[2],d=Math.hypot(x,z)||1;
   return [x/d,0,z/d];
  };""")
    one("    const p=([x,z],level)=>[x,(base(x,z)??0)+level*s.rise,z];\n    for(let j=0;j<3;j++)put([p(A,bands[j]),p(A,bands[j+1]),p(B,bands[j+1]),p(B,bands[j])],n,colors[j],11);",
        """    const hA=liftAt(...A),hB=liftAt(...B);
    if(Math.max(hA,hB)<.001)continue;
    const T=atNode(e.k),U=atNode(e.k+1);
    const side=t=>[T[0]+(U[0]-T[0])*t,T[2]+(U[2]-T[2])*t];
    const na=side(sorted[i-1]),nb=side(sorted[i]),ba=base(...A)??0,bb=base(...B)??0;
    const meter=Math.min(1,(hA+hB)/.8)*scope;
    const p=([x,z],h,y,n,[t,o])=>[x+n[0]*o*meter,y+h*t,z+n[1]*o*meter];
    for(let j=0;j<bands.length-1;j++){
     const a=bands[j],b=bands[j+1],tilt=(a[1]-b[1])*meter/Math.max(.025,(b[0]-a[0])*(hA+hB)*.5);
     const nx=(na[0]+nb[0])*.5,nz=(na[1]+nb[1])*.5,d=Math.hypot(nx,tilt,nz)||1;
     put([p(A,hA,ba,na,a),p(A,hA,ba,na,b),p(B,hB,bb,nb,b),p(B,hB,bb,nb,a)],
      [nx/d,tilt/d,nz/d],a[2],s.sheer?54:53);
    }""")
    one("const models=[LINK_SOUTH_MESA,...NEARBY_MESAS]", "const models=[LINK_HILL_CLIFF,LINK_SOUTH_MESA,...NEARBY_MESAS]")
    one(" const homeBanks=makeLinkHomeBanks();\n", "")
    one("return sanctuaryGrade(x,z,mountain+detail)+homeBanks.grade(x,z);",
        "return sanctuaryGrade(x,z,mountain+detail);")
    one("   const homeFace=s.id===44&&homeBanks.face(i,j,k);\n", "")
    a=s.index("   else if(homeFace){")
    b=s.index("else if((!wet||!styled)&&!eastWater)",a)
    s=s[:a]+"   "+s[b:]
    one("&&!mesaFace&&!homeFace&&!castle", "&&!mesaFace&&!castle")
    one('else if(mesaCollar){', '''else if(kind>52.5&&kind<54.5){
  vec4 rock=kakarikoBank(world,col);
  col=rock.rgb;
  // Keep the continuous dark line readable with the face's subtle grain.
  t=.77+.23*rock.a+.08*filteredNoise(vec2(world.x+world.z*.68,world.y)*31.);
}
else if(mesaCollar){''')
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1])
    before=p.read_text()
    result=apply(before)
    if result!=before:p.write_text(result)
