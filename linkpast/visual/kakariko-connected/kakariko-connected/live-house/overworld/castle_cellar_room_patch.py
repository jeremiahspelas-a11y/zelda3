"""Build native room 85 without changing the drop/door portal IDs."""
from pathlib import Path
def apply(source):
    if 'const castleCellar85=' in source:
        return source
    module=Path(__file__).with_name('castle-cellar-room.js').read_text()
    edits=[
     (' function geom(s){', module+'\n function geom(s){'),
     ('  if(s.type===\'room\'&&s.id===47){\n   emitWesternWell', """  if(s.type==='room'&&s.id===85){
       castleCellar85.emit(s,v,put,box);const result=new Float32Array(v);geometry.set(s.base.image,result);return result;
      }
      if(s.type==='room'&&s.id===47){
       emitWesternWell"""),
     ("return {x,y:s.type==='area'?areaHeight(s,x,z):0,z};", "return {x,y:s.type==='area'?areaHeight(s,x,z):s.id===85?castleCellar85.floorAt(s,x,z):0,z};"),
    ]
    for old,new in edits:
        if source.count(old)!=1:
            raise ValueError(f'expected exactly one anchor: {old}')
        source=source.replace(old,new,1)
    return source

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
