"""Standalone geometry/collision guard; never writes the private build."""
import math
import sys
from pathlib import Path
import unittest
from quarry_rim_patch import apply, record, RADIUS, STEPS

class QuarryRim(unittest.TestCase):
    def test_integrated_geometry(self):
        s=HTML.read_text()
        after=apply(s)
        self.assertEqual(after,apply(after),'idempotent transform')
        _,raw,_=record(s,'const QUARRY=')
        self.assertEqual(record(after,'const QUARRY=')[1],raw)
        self.assertEqual(record(after,'const QUARRY_RENDER=')[1],raw)
        _,d,_=record(after,'const data=')
        _,before,_=record(s,'const data=')
        changed={a[0] for a,b in zip(d['parts'],before['parts']) if a!=b}
        self.assertEqual(changed,{'east bank vertical cliff','east lake'})
        wall=next(p for p in d['parts'] if p[0]=='east bank vertical cliff')
        water=next(p for p in d['parts'] if p[0]=='east lake')
        level=water[1][0][1]
        beforeWater=next(p for p in before['parts'] if p[0]=='east lake')
        self.assertEqual(level,beforeWater[1][0][1])
        verts,tri=wall[1:3];floor=min(p[1] for p in verts)
        a=set(map(tuple,verts))
        self.assertTrue(all((w,wy,z) in a and (e,ey,z) in a for z,w,wy,e,ey in raw))
        wallFloor={(x,z) for x,y,z in verts if y==floor}
        for j,(x,y,z) in enumerate(water[1]):
            self.assertEqual(y,level)
            self.assertIn((x,z),wallFloor) # water extends all the way to wall
            row=raw[j//2];lip=row[1 if j%2==0 else 3]
            self.assertLessEqual(abs(x-lip),RADIUS+1e-7)
            self.assertGreaterEqual(x+1e-7,row[1])
            self.assertLessEqual(x-1e-7,row[3])
        rounded=steep=0
        for ids in tri:
            v=[verts[i] for i in ids]
            u=[v[1][i]-v[0][i] for i in range(3)];w=[v[2][i]-v[0][i] for i in range(3)]
            n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]
            self.assertGreater(math.hypot(*n),1e-10)
            if any(p[1]==floor for p in v):
                steep+=1
                self.assertLess(abs(n[1]),1e-8)
            else:rounded+=1
        self.assertGreater(rounded,1000)
        self.assertGreater(steep,100)
        for token in [' function quarryInterior(', ' function quarryFoot(', ' function quarryGrade(']:
            start=s.index(token);end=s.index('\n }',start)
            self.assertIn(s[start:end],after,'collision and dry grade unchanged')
        print(f'{len(raw)} exact crest rows; {rounded} rim faces; {steep} vertical faces; {level:.3f} water; no physical grade change')

if __name__=='__main__':
    HTML=Path(sys.argv.pop())
    unittest.main()
