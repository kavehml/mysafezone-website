"""Synchronize approved matcher identities/portraits; never infer scope from bios."""
from pathlib import Path
import json,re
ROOT=Path(__file__).resolve().parents[1]
team={t['id']:t for t in json.loads((ROOT/'data/team.json').read_text())}
scopes=json.loads((ROOT/'data/matching-scope.json').read_text())
rows=[]
for scope in scopes:
    t=team[scope['id']]
    if t.get('onlineBookingAvailable') is False:
        continue
    assert t.get('janeUrl'), 'Matcher requires a therapy booking profile'
    assert (ROOT/t['photo'].lstrip('/')).is_file()
    rows.append({**{k:t[k] for k in ('id','name','bio','photo','languages')}, **{k:scope[k] for k in ('ages','topics','styles')}})
p=ROOT/'script.js';s=p.read_text()
s,count=re.subn(r'const matchTherapists = \[.*?\];',lambda _: 'const matchTherapists = '+json.dumps(rows,ensure_ascii=False)+';',s,count=1)
assert count==1
p.write_text(s)
print('Matcher generated:',len(rows),'reviewed scopes; directory-only IDs:',[i for i,t in team.items() if i not in {r['id'] for r in rows} and t.get('janeUrl')])
