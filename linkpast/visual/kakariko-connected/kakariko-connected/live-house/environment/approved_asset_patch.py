"""Bind live instances and the gallery to the same approved reusable recipe."""
import json
from pathlib import Path

def apply(s):
    profile=json.JSONDecoder().raw_decode(s.split('const WIDE_LIGHT=',1)[1])[0]['radialOak']
    # Only shared art goes in this early binding. Placement/collision still
    # belongs to its native screen data, not to the shared art recipe.
    params={k:profile[k] for k in ('tips','bark','barkPalette','leaf','crown','umbrellaCrown','layeredCrown','canopyWidthPx','groundRuns')}
    header='const APPROVED_OAK_PROFILE='+json.dumps(params,separators=(',',':'))+';\n'
    header+=(Path(__file__).parent/'approved-oak.js').read_text()+'\n'
    marker='const data={"source_extent":'
    assert s.count(marker)==1
    return s.replace(marker,header+marker,1)
