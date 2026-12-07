"""Decode two opening messages from the local US ROM. Keep emitted JSON private."""
import hashlib
import json
import re
import sys
from pathlib import Path

def extract(rom, output, repo=None):
    rom, output = Path(rom).resolve(), Path(output).resolve()
    repo = Path(repo).resolve() if repo else next(
        p for p in Path(__file__).resolve().parents if (p/'assets/text_compression.py').is_file())
    assert hashlib.sha1(rom.read_bytes()).hexdigest() == '6d4f10a8b10e10dbe624cb23cf03b88bb8252973'
    sys.path.insert(0, str(repo / 'assets'))
    try:
        import util
        from text_compression import decode_strings_generic
        raw=util.load_rom(str(rom))
        messages=decode_strings_generic(raw.get_byte,raw.language)
    finally:
        sys.path.pop(0)
    def decode(i,speaker):
        def clean(s):
            s=s.replace('[...]','…').replace('[Name]','Link')
            s=re.sub(r'\[(?:2|3|Scroll)\]', ' ', s)
            s=re.sub(r'\[[^\]]*\]', '', s)
            return ' '.join(s.split())
        pages=[p for part in messages[i][0].split('[Waitkey]') if (p:=clean(part))]
        return {'rom':i,'speaker':speaker,'text':' '.join(pages),'pages':pages}
    data=[decode(0x1f,'Zelda'),decode(0x0d,'Link’s uncle')]
    assert 'My name is Zelda' in data[0]['text'] and 'leave the house' in data[1]['text']
    output.parent.mkdir(exist_ok=True)
    output.write_text(json.dumps(data,ensure_ascii=False),encoding='utf-8')

if __name__=='__main__':
    repo,rom,output=sys.argv[1:]
    extract(rom,output,repo)
