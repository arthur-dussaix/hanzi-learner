# Builds data/hsk*.json from the HSK 3.0 (2025) Anki export in krmanik/HSK-3.0-words-list.
# Usage: python3 tools/build_data.py "<path to New HSK (2025)/Anki xiehanzi>" data
import json,re,sys,unicodedata,html,os
SRC=sys.argv[1]; OUT=sys.argv[2]
FILES=[('1','HSK_Level_1'),('2','HSK_Level_2'),('3','HSK_Level_3'),('4','HSK_Level_4'),('5','HSK_Level_5'),('6','HSK_Level_6'),('7-9','HSK_Level_7-9')]
BAD=re.compile(r'^(surname|variant of|old variant|unofficial variant|archaic|see |used in|abbr\.|CL:|Taiwan pr\.|also pr\.|\(old\)|\(dialect\)|\(Tw\)|erhua variant|\(archaic\)|\(classical\))',re.I)
SOFT=re.compile(r'^\((Japanese surname|onom\.|literary|physics|archaic|classical|dialect|old|Buddhism|Cantonese|chemistry|slang|math\.|Chinese medicine|TCM|biology|zoology|botany|geology|old usage|euphemism|Internet slang|interj\.)\)',re.I)
TONE=str.maketrans('āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ','aaaaeeeeiiiioooouuuuüüüü')
def bare(p): return norm(p).translate(TONE)
def norm(p): return unicodedata.normalize('NFC',re.sub(r"[\s'·]",'',p)).lower()
def clean(m):
    m=html.unescape(m)
    m=re.sub(r'\(bound form\)\s*','',m)
    m=re.sub(r'\(loanword\)\s*','',m)
    m=re.sub(r'\[[^\]]*\]','',m)
    m=re.sub(r'\([^)]*[\u3400-\u9fff][^)]*\)','',m)
    m=re.sub(r'[\u3400-\u9fff|]+','',m)
    m=re.sub(r'\(\s*\)','',m)
    m=re.sub(r'\s+',' ',m).strip(' ;,')
    return m
blk=re.compile(r'pinYinWrapper">(.*?)</span></span>\s*<ul>(.*?)</ul>',re.S)
def blocks(h):
    out=[]
    for py,ul in blk.findall(h):
        py=re.sub(r'<[^>]+>','',py)
        out.append((py,re.findall(r'<li>(.*?)</li>',ul,re.S)))
    return out
seen=set();res={};miss=0;stats={}
for lvl,fn in FILES:
    rows=[];
    for line in open(f'{SRC}/{fn}.txt',encoding='utf-8'):
        c=line.rstrip('\n').split('\t')
        if len(c)<8: continue
        h,p,defs=c[0],c[2],c[7]
        key=(h,norm(p))
        if key in seen: continue
        seen.add(key)
        bs=blocks(defs)
        match=[b for b in bs if norm(b[0])==norm(p)] or [b for b in bs if bare(b[0])==bare(p) and not b[0][:1].isupper()] or [b for b in bs if bare(b[0])==bare(p)]
        score=lambda b:sum(1 for m in b[1] if not BAD.match(clean(m)) and not SOFT.match(clean(m)))
        match=sorted(match,key=score,reverse=True)
        if not match: miss+=1; match=[b for b in bs if not b[0][:1].isupper()] or bs
        ms=[]
        for b in match:
            good=[clean(m) for m in b[1] if not BAD.match(clean(m))]
            good=[m for m in good if not SOFT.match(m)] or good
            parts=[x.strip() for m in good for x in m.split(';') if x.strip()]
            parts=[x for x in parts if not (x.startswith('(') and len(x)>38)] + [x for x in parts if x.startswith('(') and len(x)>38]
            ms+=parts
            if ms: break
        if not ms:
            ms=['']
        d=ms[0]
        if not d: rows.append([h,unicodedata.normalize('NFC',p.strip()),'']); continue
        if len(ms)>1 and len(d)+len(ms[1])<34: d+=', '+ms[1]
        if len(d)>52: d=d[:50].rsplit(' ',1)[0]+'…'
        rows.append([h,unicodedata.normalize('NFC',p.strip()),d])
    res[lvl]=rows
allw={r[0]:r[2] for rows in res.values() for r in rows if r[2]}
for rows in res.values():
    for r in rows:
        if not r[2] or r[2].lower().startswith(('erhua variant','variant of')):
            base=r[0][:-1] if r[0].endswith('儿') else r[0]
            r[2]=allw.get(base) or r[2] or '—'
OV={**{'呢|ne': 'particle: and…?, what about…?', '们|men': 'plural marker (we, you, they…)', '些|xiē': 'some, a few', '着|zhe': 'particle: -ing (ongoing action or state)', '啊|a': 'ah, oh (sentence particle)', '得|de': 'particle linking a verb to its degree or result', '打|dǎ': 'to hit, to play (sport), to make (a call)', '个|gè': '(general classifier) piece, item', '当|dàng': 'to treat as, suitable'},'一点儿': 'a little, a bit', '好玩儿': 'fun, amusing', '面条儿': 'noodles', '小孩儿': 'child, kid', '一块儿': 'together', '聊天儿': 'to chat', '体检': 'physical exam, check-up', '差点儿': 'almost, nearly', '干活儿': 'to work, to do manual labor', '纪录': 'record (e.g. world record)', '媳妇': 'wife, daughter-in-law', '下功夫': 'to put in effort', '大伙儿': 'everybody', '标识': 'sign, mark, logo', '瞅': 'to look at', '玩意儿': 'thing, gadget, toy', '做主': 'to make the decision', '纯朴': 'simple, honest', '磨炼': 'to temper oneself, to steel', '泰斗': 'leading authority', '老伴儿': '(of an elderly couple) husband or wife', '没准儿': 'maybe, not sure', '纳闷儿': 'puzzled, bewildered', '得意扬扬': 'elated, proud of oneself', '打盹儿': 'to doze off, to nap', '口哨儿': 'whistle', '人缘儿': 'popularity, relations with others', '做证': 'to testify, to give evidence', '只|zhī': '(classifier for animals, one of a pair)', '当|dāng': 'to be, to act as, when', '派|pài': 'faction, group, to send', '老|lǎo': 'old, always', '姓|xìng': 'surname, to be surnamed', '贵姓|guìxìng': 'what is your surname? (polite)'}
for rows in res.values():
    for r in rows:
        k=r[0]+'|'+r[1]
        if k in OV: r[2]=OV[k]
        elif r[0] in OV and '|' not in r[0]: r[2]=OV[r[0]]
for lvl,rows in res.items():
    json.dump(rows,open(f'{OUT}/hsk{lvl}.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
    print(lvl,len(rows),os.path.getsize(f'{OUT}/hsk{lvl}.json'))
print('no exact pinyin match:',miss)
