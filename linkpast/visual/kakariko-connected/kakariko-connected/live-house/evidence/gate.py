"""Region promotion gate. A wiki link does not certify geometry or collision."""
import argparse,json,subprocess
from pathlib import Path
from urllib.parse import urlsplit

HERE=Path(__file__).resolve().parent
SITE_FIELD='dist/connected-village/world/light-field.bin'
P=512*512
STATES={'verified','interpreted','open'}

def require(ok,msg):
    if not ok:raise ValueError(msg)

def load_registry(path=HERE/'claims.json'):
    d=json.loads(path.read_text())
    require((d['version'],d['world'],d['edition'])==(1,'Light World','A Link to the Past (SNES)'),'Wrong evidence edition or world')
    for id,record in d['screens'].items():
        require(str(int(id))==id and 0<=int(id)<64,'Invalid Light World screen '+id)
        require(record['region'].strip() and record['mobile'] in ('pending','verified'),'Missing region or mobile status')
        ids=set()
        require(bool(record['claims']),'Empty review for screen '+id)
        for c in record['claims']:
            require(c['id'] not in ids,'Duplicate claim: '+c['id']);ids.add(c['id'])
            require(c['state'] in STATES,'Unknown confidence: '+c['id'])
            url=urlsplit(c['wiki'])
            require(url.scheme=='https' and url.hostname=='zeldawiki.wiki' and url.path.startswith('/wiki/'),'Expected a Zelda Wiki article')
            require(all(type(c[k]) is str and c[k].strip() for k in ('sprite','rom','decision')),'Missing evidence layer: '+c['id'])
            require(bool(c['checks']) and all((HERE.parent/p).is_file() for p in c['checks']),'Missing test reference: '+c['id'])
    for name,structure in d.get('structures',{}).items():
        r=d['screens'].get(str(structure['owner']))
        require(r is not None and any(c['id']==structure['claim'] for c in r['claims']),'Unreviewed shared structure '+name)
        if structure.get('geometryOnly') is True:continue
        require(0<=structure['oldFeature']<256 and 0<=structure['newFeature']<256 and structure['oldFeature']!=structure['newFeature'],'Invalid structure feature')
        require(type(structure['cells']) is int and structure['cells']>0,'Invalid exact structure size')
    return d

def verify_claims(registry,screen,selected,final=False):
    require(str(screen) in registry['screens'],f'Screen {screen} has no reviewed evidence record')
    r=registry['screens'][str(screen)]
    lookup={c['id']:c for c in r['claims']}
    require(bool(selected) and len(set(selected))==len(selected),'Name each proposed change once with --claim')
    for id in selected:
        require(id in lookup,f'Screen {screen} has no evidence for {id}')
        require(lookup[id]['state']!='open',f'Screen {screen}: {id} is unresolved; verify the source before changing it')
    if final:
        holds=[c['id'] for c in r['claims'] if c['state']=='open']
        require(not holds,'Screen not ready for final: '+', '.join(holds))
        require(r['mobile']=='verified' and bool(r.get('mobile_evidence','').strip()),'Android playtest not recorded')
    return [lookup[id]['state'] for id in selected]

def check_fields(old,new,screen):
    require(len(old)==len(new)==6*P,'Field version mismatch; record and review the migration separately')
    require(old[:P]==new[:P],'Native collision changed; use a separate mechanics review')
    spans=[]
    for start,width in ((P,3),(P*4,1),(P*5,1)):
        v=old[start:start+width*P];w=new[start:start+width*P]
        if v==w:continue
        for j in range(8):
            for i in range(8):
                if j*8+i==screen:continue
                for z in range(j*64,(j+1)*64):
                    lo=(z*512+i*64)*width;hi=lo+64*width
                    require(v[lo:hi]==w[lo:hi],f'Out-of-scope change in screen {j*8+i}')
        spans.append(start)
    return spans

def check_structure(old,new,spec,screens):
    require(len(old)==len(new)==6*P,'Field version mismatch')
    require(old[:5*P]==new[:5*P],'Shared structure may not change native collision, terrain tones, or water')
    owner=spec['owner']
    ids={s['id'] for s in screens if s['owner']==owner}
    require(owner in ids and len(ids)>1,'No matching native shared structure')
    if spec.get('geometryOnly') is True:
        require(old==new,'Geometry-only scope must preserve the entire field')
        return ids,0
    count=0
    for q,(a,b) in enumerate(zip(old[5*P:],new[5*P:])):
        if a==b:continue
        i,j=q%512,q//512
        require(i//64+8*(j//64) in ids,'Shared structure spills outside its native owner')
        require((a,b)==(spec['oldFeature'],spec['newFeature']) and old[q]==0,'Unrelated material or non-dry cell changed')
        count+=1
    require(count==spec['cells'],'Shared structure cell count changed from its evidence record')
    return ids,count


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--screen',type=int)
    p.add_argument('--claim',action='append',default=[])
    p.add_argument('--structure',help='Named and evidence-backed native structure crossing render-cell borders')
    p.add_argument('--final',action='store_true')
    p.add_argument('--base-site',help='Last accepted private Site commit for this chunk')
    p.add_argument('--root',type=Path,default=Path.cwd())
    a=p.parse_args()
    try:
        r=load_registry()
        if a.screen is None:
            require(not a.claim and not a.final and not a.base_site and not a.structure,'Select the screen for a scoped release check')
            print('Area workflow: evidence structure and test references passed.')
            return
        status=verify_claims(r,a.screen,a.claim,a.final)
        require(bool(a.base_site),'Select the last accepted private Site commit with --base-site')
        require(len(a.base_site)==40 and all(ch in '0123456789abcdef' for ch in a.base_site),'Use a full Git commit SHA as the baseline')
        site=a.root.resolve()/'kakariko-reference/private-site'
        before=subprocess.check_output(['git','-C',str(site),'show',f'{a.base_site}:{SITE_FIELD}'])
        after=(site/SITE_FIELD).read_bytes()
        if a.structure:
            spec=r.get('structures',{}).get(a.structure)
            require(spec and spec['owner']==a.screen and a.claim==[spec['claim']],'Shared structure requires its named owner and one matching evidence claim')
            atlas=json.loads((site/'dist/connected-village/world/overworld-light.json').read_text())
            ids,count=check_structure(before,after,spec,atlas['screens'])
            print(f'Checked the single ROM-owned structure in {sorted(ids)}: '+(str(count)+' evidenced field cells.' if count else 'no field changes.'))
        else:
            check_fields(before,after,a.screen)
        print(f'Screen {a.screen} passed the scoped evidence and field checks ({", ".join(status)}).')
        print('Still required: full regression suite, visual comparison, and declared device coverage.')
    except (ValueError,KeyError,TypeError,FileNotFoundError,subprocess.CalledProcessError) as e:
        p.exit(1,f'Area workflow blocked: {e}\n')
if __name__=='__main__':main()
