"""Visual-only output transform; no terrain, route, portal or HTML source edits."""
from pathlib import Path
ROOT = Path(__file__).resolve().parent

def apply(html):
    if 'function fitCastleUpperSpriteRoof(' in html:
        return html
    anchor = 'function drawCastleExterior(s,meta,field,put){'
    plan = 'const plan=castleExteriorPlan(meta,field);'
    assert html.count(anchor) == html.count(plan) == 1
    html = html.replace(anchor, (ROOT/'castle-upper-sprite-roof.js').read_text()+'\n'+anchor, 1)
    return html.replace(plan, 'const plan=fitCastleUpperSpriteRoof(castleExteriorPlan(meta,field),meta);', 1)
