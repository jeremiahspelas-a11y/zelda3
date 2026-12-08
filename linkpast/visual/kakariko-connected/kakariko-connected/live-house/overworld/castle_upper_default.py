"""Make fitted upper-castle geometry available by default without enabling the test vestibule."""
def apply(s):
 a=" const castleUpper=vestibuleData?.upper&&typeof makeCastleUpper==='function'?makeCastleUpper(meta.terrace,castleFeet):null;"
 b=" const castleUpper=typeof makeCastleUpper==='function'&&(!vestibuleData||vestibuleData.upper)?makeCastleUpper(meta.terrace,meta.castleFootprints):null;"
 assert s.count(a)==1
 return s.replace(a,b,1)
