from gate import P,check_structure,check_fields,load_registry,verify_claims
import unittest
class Cases(unittest.TestCase):
    def setUp(self): self.r=load_registry()
    def test_reviewed(self):
        self.assertEqual(verify_claims(self.r,27,['courtyard-props']),['verified'])
        self.assertEqual(verify_claims(self.r,19,['west-shelf']),['interpreted'])
    def test_unresolved(self):
        with self.assertRaisesRegex(ValueError,'unresolved'):verify_claims(self.r,27,['castle-interior-route'])
    def test_not_indexed(self):
        with self.assertRaisesRegex(ValueError,'no reviewed'):verify_claims(self.r,26,['anything'])
    def test_final_holds(self):
        with self.assertRaisesRegex(ValueError,'not ready'):verify_claims(self.r,27,['moat'],True)
        with self.assertRaisesRegex(ValueError,'Android'):verify_claims(self.r,24,['well-drop'],True)
    def test_only_local_field(self):
        old=bytes(6*P)
        new=bytearray(old);new[5*P+192*512+192]=7
        self.assertEqual(check_fields(old,new,27),[5*P])
        new[5*P+192*512+256]=7
        with self.assertRaisesRegex(ValueError,'screen 28'):check_fields(old,new,27)
        new[0]=1
        with self.assertRaisesRegex(ValueError,'collision changed'):check_fields(old,new,27)
    def test_one_native_structure(self):
        old=bytes(6*P)
        new=bytearray(old);new[5*P+256*512+256]=8
        lut=[dict(id=i,owner=27 if i in (27,28,35,36) else i) for i in range(64)]
        spec=self.r['structures']['castle-terrace']|{'cells':1}
        self.assertEqual(check_structure(old,new,spec,lut),({27,28,35,36},1))
        new[5*P+161*512+256]=8
        with self.assertRaisesRegex(ValueError,'outside'):check_structure(old,new,spec,lut)
    def test_geometry_only_field_unchanged(self):
        old=bytes(6*P);new=bytearray(old)
        spec=self.r['structures']['castle-walls']
        lut=[dict(id=i,owner=27 if i in (27,28,35,36) else i) for i in range(64)]
        self.assertEqual(check_structure(old,new,spec,lut),({27,28,35,36},0))
        new[5*P+256*512+256]=8
        with self.assertRaisesRegex(ValueError,'entire field'):check_structure(old,new,spec,lut)
if __name__=='__main__':unittest.main()
