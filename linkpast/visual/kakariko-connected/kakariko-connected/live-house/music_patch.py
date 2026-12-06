"""Wire the original adaptive score into the existing connected world and HUD."""
from pathlib import Path

MUSIC = Path(__file__).resolve().parent / 'music'

def add_music(s, out):
    # Use the actual world's spatial owner rather than display text or a second map.
    scene = 'return {referenceOpen,'
    init = 'window.connectedVillage=conn.debug;'
    assert s.count(scene) == 1 and s.count(init) == 1
    s = s.replace(scene, 'return {musicArea:()=>owner(walker.x,walker.z),referenceOpen,', 1)
    code = (MUSIC / 'score.js').read_text() + '\n' + (MUSIC / 'ui.js').read_text()
    return s.replace(init, init + '\n' + code, 1)
