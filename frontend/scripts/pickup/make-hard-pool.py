import re,json,os,shutil
from collections import Counter
R='src/main/resources/'
blocked={w.strip().lower() for w in open(R+'blocked-words.txt',encoding='utf-8') if w.strip()}
family={w.strip().upper() for w in open(R+'family-words.txt',encoding='utf-8') if w.strip()}
t=open('src/test/java/com/crossword/ShippedPuzzlesTest.java',encoding='utf-8').read()
retired=set()
for line in t.split(chr(10)):
    q=line.strip().rstrip(',')
    if len(q)>2 and q[0]==chr(34) and q[-1]==chr(34):
        s=q[1:-1].replace(chr(92)+chr(34),chr(34))
        if s.count('|')==2: retired.add(s)
print(len(retired),'retired')
src='<OLDPOOL>/src/main/resources/campaign/'
dst=R+'campaign-hard/'
os.makedirs(dst,exist_ok=True)
kept=drop=0;reasons=Counter()
for f in sorted(os.listdir(src)):
    m=re.match(r'(.+)-v(\d+)\.json$',f)
    if int(m.group(2))>=12: continue
    p=json.load(open(src+f,encoding='utf-8'))
    world=f.split('-')[0];bad=None
    for d in('across','down'):
        for e in p[d]:
            a=e['answer'];c=e.get('clue','')
            if a in family: bad='family'
            if f'{world}|{a}|{c}' in retired: bad='retired'
            for w in re.split(r'[^a-z]+',c.lower()):
                if w in blocked: bad='blocked'
                if len(w)>len(a) and w.startswith(a.lower()) and len(a)>=3: bad='root'
    if bad: drop+=1;reasons[bad]+=1;continue
    shutil.copy(src+f,dst+f);kept+=1
print(kept,drop,dict(reasons))
c=Counter(re.sub(r'-v\d+\.json$','',f) for f in os.listdir(dst))
print(min(c.values()),len(c),sorted(c.items(),key=lambda x:x[1])[:6])
