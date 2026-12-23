# Đọc bảng wikitext thành lưới ô (có rowspan/colspan)
import re,html
def strip(c):
    c=re.sub(r'<ref[^>/]*/>','',c); c=re.sub(r'<ref[^>]*>.*?</ref>','',c,flags=re.S); c=re.sub(r'<!--.*?-->','',c,flags=re.S)
    c=re.sub(r'\[\[(?:ファイル|File|画像|Image):[^\[\]]*(?:\[\[[^\]]*\]\][^\[\]]*)*\]\]','',c,flags=re.I)
    c=re.sub(r'\[\[(?:[^\]|]*\|)?([^\]|]*)\]\]',r'\1',c)
    c=re.sub(r"'''?",'',c); c=re.sub(r'<br\s*/?>','/',c); 
    for _ in range(4):
        c=re.sub(r'\{\{(?:[Rr]uby|読み仮名|Ruby-ja)\|([^|{}]*)\|[^{}]*\}\}',r'\1',c)
        c=re.sub(r'\{\{(?:[Ss]maller|[Ss]mall|nowrap|Nowrap|0|color|Color|fontcolor)\|([^|{}]*)\}\}',r'\1',c)
        c=re.sub(r'\{\{(?:color|Color|Fontcolor|fontcolor)\|[^|{}]*\|([^|{}]*)\}\}',r'\1',c)
    c=re.sub(r'<[^>]+>','',c); c=html.unescape(c).replace('\xa0',' ')
    return c.strip()
def split_cells(line,sep):
    out=[];d=0;cur='';i=0
    while i<len(line):
        two=line[i:i+2]
        if two in('[[','{{'): d+=1;cur+=two;i+=2;continue
        if two in(']]','}}'): d-=1;cur+=two;i+=2;continue
        if two==sep and d<=0: out.append(cur);cur='';i+=2;continue
        cur+=line[i];i+=1
    out.append(cur);return out
def cell(raw):
    raw=re.sub(r'\{\{(?:[Rr]ight|[Ll]eft|[Cc]enter)\}\}\|?',' style=""|',raw,count=1)
    # tách phần thuộc tính trước dấu |
    d=0
    for i in range(len(raw)):
        two=raw[i:i+2]
        if two in('[[','{{'): d+=1
        elif two in(']]','}}'): d-=1
        elif raw[i]=='|' and d<=0 and raw[i:i+2]!='||' :
            a=raw[:i]
            if '[[' in a: break
            if '{{' in a and not re.match(r'\s*(?:rowspan|colspan|style|class|align|width|bgcolor|\{\{(?:right|left|center|Right|Left|Center|Rh|rh|N/A|n/a)[^}]*\}\})',a): break
            rs=re.search(r'rowspan\s*=\s*"?\s*(\d+)',a); cs=re.search(r'colspan\s*=\s*"?\s*(\d+)',a)
            return raw[i+1:],int(rs.group(1)) if rs else 1,int(cs.group(1)) if cs else 1,a
    return raw,1,1,''
def tables(x):
    # trả danh sách bảng cấp ngoài cùng: (start,end,text)
    out=[];st=[]
    for m in re.finditer(r'\{\{\{|\}\}\}|\{\||\|\}(?!\})',x):
        if m.group(0)=='{|': st.append(m.start())
        elif m.group(0)=='|}' and st:
            s=st.pop()
            out.append((s,m.end(),x[s:m.end()],len(st)))
    return sorted(out)
def grid(t,raw=False):
    t=re.sub(r'<!--.*?-->','',t,flags=re.S)
    lines=t.split('\n'); rows=[];cur=None;buf=None
    def flush():
        nonlocal buf
        if buf is not None: cur.append(buf); buf=None
    depth=0
    for ln in lines[1:]:
        s=ln.strip()
        if depth==0 and s.startswith('|-'):
            if cur is not None: flush(); rows.append(cur)
            cur=[];buf=None;continue
        if depth==0 and s.startswith('|+'): continue
        if depth==0 and s.startswith('|}'): break
        if depth==0 and s and s[0] in '|!':
            if cur is None: cur=[]
            flush(); h=s[0]=='!'
            body=s[1:]
            parts=split_cells(body,'||')
            if h: parts=[q for p in parts for q in split_cells(p,'!!')]
            for p in parts[:-1]: cur.append((h,p))
            buf=(h,parts[-1])
        else:
            if buf is not None: buf=(buf[0],buf[1]+'\n'+ln)
        depth+=ln.count('{{')-ln.count('}}') + ln.count('{|') - (ln.count('|}')-ln.count('|}}') if '|}' in ln else 0)
        if depth<0: depth=0
    if cur is not None: flush(); rows.append(cur)
    g=[];span={}
    for r in rows:
        row=[];ci=0;it=iter(r);k=0
        def fill():
            nonlocal ci
            while ci in span:
                n,v=span[ci]; row.append(v)
                if n<=1: del span[ci]
                else: span[ci]=(n-1,v)
                ci+=1
        fill()
        for h,c in r:
            fill()
            b,rs,cs,a=cell(c)
            v=b if raw else strip(b)
            for _ in range(cs):
                row.append(v)
                if rs>1: span[ci]=(rs-1,v)
                ci+=1
            fill()
        g.append(row)
    return g
