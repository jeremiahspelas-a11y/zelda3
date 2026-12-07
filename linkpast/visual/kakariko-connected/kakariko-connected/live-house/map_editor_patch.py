"""Link out to the editable draft without applying it to the playable world."""
from pathlib import Path

def install(s, out):
    def one(a, b):
        nonlocal s
        assert s.count(a) == 1, (a[:120], s.count(a))
        s = s.replace(a, b, 1)
    one("  visit.hidden=true;", """  visit.hidden=true;
  const edit=make(status,'a','wide-visit','Edit draft');
  edit.href='./map-editor/?screen=27';""")
    one("status:mapStatus,visit,port,", "status:mapStatus,visit,edit,port,")
    one("  mapUI.visit.hidden=!pick||mapMode!=='light';", """  mapUI.visit.hidden=!pick||mapMode!=='light';
  mapUI.edit.hidden=mapMode!=='light';
  const draftScreen=pick?.id??(wideLight?.idAt(walker.x,walker.z)??27);
  mapUI.edit.href='./map-editor/?screen='+(draftScreen>=0?draftScreen:27);""")
    here=Path(__file__).resolve().parent/'map-editor'
    dest=out.parent/'map-editor'
    dest.mkdir(exist_ok=True)
    for name in ('index.html','style.css','editor.mjs','model.mjs'):
        (dest/name).write_bytes((here/name).read_bytes())
    return s
