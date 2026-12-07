from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'const LINK_HOME_BANKS=' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:130],s.count(a))
        s=s.replace(a,b,1)
    one('function makeWideLight(meta,bytes,', (HERE/'link-home-banks.js').read_text()+'\nfunction makeWideLight(meta,bytes,')
    one(' const eastMoundCells=new Set(', ' const homeBanks=makeLinkHomeBanks();\n const eastMoundCells=new Set(')
    one('return sanctuaryGrade(x,z,mountain+detail);', 'return sanctuaryGrade(x,z,mountain+detail)+homeBanks.grade(x,z);')
    one('   const surfaceColor=botanized?', '   const homeFace=s.id===44&&homeBanks.face(i,j,k);\n   const surfaceColor=botanized?')
    one("   else if((!wet||!styled)&&!eastWater)put(floor,",
        """   else if(homeFace){
    // Actual terrain is the bank mesh. Align the dirt normal to its grade
    // and do not stack a second flat collision-proxy wall on top.
    const nx=(floor[0][1]+floor[1][1])-(floor[2][1]+floor[3][1]);
    const nz=(floor[0][1]+floor[3][1])-(floor[1][1]+floor[2][1]);
    const l=Math.hypot(nx,1,nz);
    put(floor,[nx/l,1/l,nz/l],[.52,.414,.257],51);
   }else if((!wet||!styled)&&!eastWater)put(floor,""")
    one("&&!castle&&!tree&&!fitted&&!fence&&!stoneRail&&bridge", "&&!homeFace&&!castle&&!tree&&!fitted&&!fence&&!stoneRail&&bridge")
    one('if(N.y>.43&&(referenceMode', """bool homeBank=kind>50.5&&kind<51.5;
if((!homeBank||referenceMode&&worldBuildingGround<.5)&&N.y>.43&&(referenceMode""")
    one('else if(kind>49.5&&kind<50.5){', """else if(homeBank){
  vec2 q=vec2(world.x+world.z*.58,world.y);
  float grain=filteredNoise(q*28.),patch=noise(world.xz*.81);
  float stratum=.5+.5*sin(world.y*35.+2.2*noise(q*2.9));
  vec3 earth=mix(vec3(.39,.297,.167),vec3(.63,.495,.292),.23+.48*patch+.11*stratum);
  vec3 turf=mix(vec3(.274,.378,.191),vec3(.400,.491,.245),patch);
  col=mix(earth,turf,smoothstep(.80,.967,N.y));
  t=.89+.19*grain+.06*filteredNoise(q*63.);
}
else if(kind>49.5&&kind<50.5){""")
    return s
