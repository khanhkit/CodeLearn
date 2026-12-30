#!/usr/bin/env python3
"""Dependency-free text extraction for the supplied PDF 1.5 file.

Supports this source's xref stream, Flate streams, Type0/Identity-H fonts,
ToUnicode CMaps and embedded TrueType cmap fallback. It does not OCR images.
It preserves page and text-block coordinates for later visual QA.
"""
from __future__ import annotations
import argparse, hashlib, json, re, struct, zlib
from pathlib import Path


def parse_cmap(raw: bytes):
    mapping = {}; code_len = 2
    def u16_text(hex_bytes: bytes) -> str:
        return bytes.fromhex(hex_bytes.decode()).decode('utf-16-be', 'replace')
    for block in re.finditer(rb'beginbfchar(.*?)endbfchar', raw, re.S):
        for src, dst in re.findall(rb'<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>', block.group(1)):
            sb = bytes.fromhex(src.decode()); mapping[sb] = u16_text(dst); code_len = len(sb)
    for block in re.finditer(rb'beginbfrange(.*?)endbfrange', raw, re.S):
        body = block.group(1)
        for src_a, src_b, arr in re.findall(rb'<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*\[(.*?)\]', body, re.S):
            first, last = int(src_a,16), int(src_b,16); nbytes=len(bytes.fromhex(src_a.decode())); code_len=nbytes
            values=re.findall(rb'<([0-9a-fA-F]+)>', arr)
            for i, dst in enumerate(values[:last-first+1]): mapping[(first+i).to_bytes(nbytes,'big')] = u16_text(dst)
        for src_a, src_b, dst_a in re.findall(rb'<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>', body):
            first,last=int(src_a,16),int(src_b,16); nbytes=len(bytes.fromhex(src_a.decode())); code_len=nbytes
            dst=bytes.fromhex(dst_a.decode()); base=int.from_bytes(dst,'big')
            for i in range(last-first+1): mapping[(first+i).to_bytes(nbytes,'big')] = (base+i).to_bytes(len(dst),'big').decode('utf-16-be','replace')
    return mapping, code_len


def ttf_gid_to_unicode(font_bytes: bytes):
    """Build a best-effort inverse of embedded TrueType cmap: GID -> Unicode."""
    if len(font_bytes) < 16: return {}
    num_tables=struct.unpack_from('>H',font_bytes,4)[0]
    tables={}
    for i in range(num_tables):
        off=12+i*16
        tag=font_bytes[off:off+4]
        if off+16>len(font_bytes): break
        _,toff,tlen=struct.unpack_from('>III',font_bytes,off+4)
        if toff+tlen<=len(font_bytes): tables[tag]=(toff,tlen)
    if b'cmap' not in tables: return {}
    base,_=tables[b'cmap']; version,n=struct.unpack_from('>HH',font_bytes,base)
    best=[]
    for i in range(n):
        platform,encoding,offset=struct.unpack_from('>HHI',font_bytes,base+4+8*i)
        sub=base+offset
        if sub+2>len(font_bytes): continue
        fmt=struct.unpack_from('>H',font_bytes,sub)[0]
        score=(100 if platform==3 and encoding in (1,10) else 50 if platform==0 else 0)
        if fmt in (4,12) and score: best.append((score,fmt,sub))
    out={}
    for _,fmt,sub in sorted(best, reverse=True):
        try:
            if fmt==12:
                _,_,length,_,groups=struct.unpack_from('>HHIII',font_bytes,sub)
                for j in range(groups):
                    a,b,g=struct.unpack_from('>III',font_bytes,sub+16+12*j)
                    for cp in range(a,b+1):
                        gid=g+cp-a
                        if gid and gid not in out: out[gid]=chr(cp)
            else:
                _,length,_,seg2=struct.unpack_from('>HHHH',font_bytes,sub)
                seg=seg2//2; p=sub+14
                end=list(struct.unpack_from('>'+('H'*seg),font_bytes,p)); p+=2*seg+2
                start=list(struct.unpack_from('>'+('H'*seg),font_bytes,p)); p+=2*seg
                delta=list(struct.unpack_from('>'+('h'*seg),font_bytes,p)); p+=2*seg
                ro_pos=p; ro=list(struct.unpack_from('>'+('H'*seg),font_bytes,p))
                for i in range(seg):
                    for cp in range(start[i],end[i]+1):
                        if cp==0xFFFF: continue
                        if ro[i]==0: gid=(cp+delta[i])&0xFFFF
                        else:
                            at=ro_pos+2*i+ro[i]+2*(cp-start[i])
                            if at+2>sub+length: continue
                            gid=struct.unpack_from('>H',font_bytes,at)[0]
                            if gid: gid=(gid+delta[i])&0xFFFF
                        if gid and gid not in out: out[gid]=chr(cp)
        except (struct.error, ValueError, OverflowError): continue
    return out


def pdf_literal(raw: bytes) -> bytes:
    out=bytearray(); i=0
    while i<len(raw):
        c=raw[i]
        if c!=92: out.append(c); i+=1; continue
        i+=1
        if i>=len(raw): break
        c=raw[i]
        if c in b'nrtbf': out.append({110:10,114:13,116:9,98:8,102:12}[c]); i+=1
        elif c in b'()\\': out.append(c); i+=1
        elif c in (10,13):
            if c==13 and i+1<len(raw) and raw[i+1]==10: i+=1
            i+=1
        elif 48<=c<=55:
            ds=bytes([c]); i+=1
            for _ in range(2):
                if i<len(raw) and 48<=raw[i]<=55: ds+=bytes([raw[i]]); i+=1
                else: break
            out.append(int(ds,8)&255)
        else: out.append(c); i+=1
    return bytes(out)


class PDF:
    def __init__(self,path:Path):
        self.path=path; self.data=path.read_bytes(); self.sha=hashlib.sha256(self.data).hexdigest(); self.entries={}
        if b'/Encrypt' in self.data: raise RuntimeError('Encrypted PDF: extraction intentionally stopped')
        sx=int(re.search(rb'startxref\s+(\d+)',self.data).group(1))
        xm=re.match(rb'(\d+)\s+(\d+)\s+obj\s*(.*?)\bstream\r?\n',self.data[sx:],re.S)
        if not xm: raise RuntimeError('Unsupported xref layout')
        xd=xm.group(3); length=int(re.search(rb'/Length\s+(\d+)',xd).group(1)); payload=self.data[sx+xm.end():sx+xm.end()+length]
        if b'/FlateDecode' in xd: payload=zlib.decompress(payload)
        widths=[int(v) for v in re.search(rb'/W\s*\[([^]]+)\]',xd).group(1).split()]
        ix=[int(v) for v in re.search(rb'/Index\s*\[([^]]+)\]',xd).group(1).split()]; p=0
        for first,count in zip(ix[::2],ix[1::2]):
            for no in range(first,first+count):
                fields=[]
                for width in widths:
                    fields.append(int.from_bytes(payload[p:p+width],'big') if width else 0); p+=width
                if fields[0]==1: self.entries[no]=(fields[1],fields[2])
        root=int(re.search(rb'/Root\s+(\d+)\s+\d+\s+R',xd).group(1))
        self.page_root=int(re.search(rb'/Pages\s+(\d+)\s+\d+\s+R',self.obj(root)).group(1))

    def obj(self,no:int)->bytes:
        off,_=self.entries[no]
        m=re.match(rb'\d+\s+\d+\s+obj\b(.*?)\bendobj',self.data[off:],re.S)
        if not m: raise RuntimeError(f'Broken object {no}')
        return m.group(1)

    def stream(self,no:int)->bytes:
        off,_=self.entries[no]; body=self.obj(no); m=re.search(rb'\bstream\r?\n',body)
        length_match=re.search(rb'/Length\s+(\d+)',body[:m.start()])
        if not length_match: raise RuntimeError(f'Indirect stream length on object {no}')
        length=int(length_match.group(1)); header=re.match(rb'\d+\s+\d+\s+obj\b',self.data[off:]).end()
        out=self.data[off+header+m.end():off+header+m.end()+length]
        if b'/FlateDecode' in body[:m.start()]: out=zlib.decompress(out)
        return out

    def pages(self):
        result=[]
        def walk(no):
            body=self.obj(no)
            if re.search(rb'/Type\s*/Page(?!s)',body): result.append((no,body)); return
            m=re.search(rb'/Kids\s*\[(.*?)\]',body,re.S)
            if m:
                for n,_ in re.findall(rb'(\d+)\s+(\d+)\s+R',m.group(1)): walk(int(n))
        walk(self.page_root); return result

    def font_record(self,font_no:int):
        body=self.obj(font_no); record={'object':font_no,'cmap':None,'code_len':1,'gidmap':None,'identity':False}
        tu=re.search(rb'/ToUnicode\s+(\d+)\s+\d+\s+R',body)
        if tu: record['cmap'],record['code_len']=parse_cmap(self.stream(int(tu.group(1))))
        if b'/Identity-H' in body: record['code_len']=2; record['identity']=True
        desc_ref=re.search(rb'/DescendantFonts\s*\[\s*(\d+)\s+\d+\s+R',body)
        child=self.obj(int(desc_ref.group(1))) if desc_ref else body
        desc=re.search(rb'/FontDescriptor\s+(\d+)\s+\d+\s+R',child)
        if desc:
            desc_body=self.obj(int(desc.group(1)))
            ff=re.search(rb'/FontFile2\s+(\d+)\s+\d+\s+R',desc_body)
            if ff:
                try: record['gidmap']=ttf_gid_to_unicode(self.stream(int(ff.group(1))))
                except Exception: pass
        return record

    def decode(self,raw:bytes,font:dict)->str:
        cm=font.get('cmap'); n=font.get('code_len',1); out=[]
        if n>1 and len(raw)%n: return '\uFFFD'
        for i in range(0,len(raw),n):
            code=raw[i:i+n]
            if cm and code in cm: out.append(cm[code]); continue
            if font.get('identity') and font.get('gidmap'):
                gid=int.from_bytes(code,'big'); out.append(font['gidmap'].get(gid,'\uFFFD')); continue
            if n==1:
                out.append(raw[i:i+n].decode('cp1252','replace'))
            else: out.append('\uFFFD')
        return ''.join(out)

    def extract(self):
        out=[]; summary=[]
        for page_no,(page_obj,page_body) in enumerate(self.pages(),1):
            fm=re.search(rb'/Font\s*<<(.*?)>>',page_body,re.S); fonts={}
            if fm:
                for fn,ref in re.findall(rb'/(F\w+)\s+(\d+)\s+\d+\s+R',fm.group(1)):
                    fonts[fn.decode()]=self.font_record(int(ref))
            cm=re.search(rb'/Contents\s*(\[.*?\]|\d+\s+\d+\s+R)',page_body,re.S); content_refs=[int(n) for n,_ in re.findall(rb'(\d+)\s+(\d+)\s+R',cm.group(1))] if cm else []
            blocks=[]
            for co in content_refs:
                content=self.stream(co)
                for bt in re.finditer(rb'\bBT\b(.*?)\bET\b',content,re.S):
                    chunk=bt.group(1); fms=list(re.finditer(rb'/(F\w+)\s+[+-]?[0-9.]+\s+Tf',chunk))
                    if not fms: continue
                    fname=fms[-1].group(1).decode(); font=fonts.get(fname,{'cmap':None,'code_len':1})
                    td=list(re.finditer(rb'([+-]?[0-9.]+)\s+([+-]?[0-9.]+)\s+Td',chunk)); x=y=None
                    if td: x=float(td[-1].group(1)); y=float(td[-1].group(2))
                    else:
                        tm=list(re.finditer(rb'[+-]?[0-9.]+\s+[+-]?[0-9.]+\s+[+-]?[0-9.]+\s+[+-]?[0-9.]+\s+([+-]?[0-9.]+)\s+([+-]?[0-9.]+)\s+Tm',chunk))
                        if tm: x=float(tm[-1].group(1)); y=float(tm[-1].group(2))
                    pieces=[]
                    for token in re.finditer(rb'<([0-9A-Fa-f\s]+)>|\(((?:\\.|[^\\)])*)\)',chunk):
                        if token.group(1) is not None:
                            h=re.sub(rb'\s+',b'',token.group(1))
                            if len(h)%2: continue
                            raw=bytes.fromhex(h.decode())
                        else: raw=pdf_literal(token.group(2))
                        txt=self.decode(raw,font)
                        if txt: pieces.append(txt)
                    txt=''.join(pieces).replace('\x00','').strip()
                    if txt: blocks.append({'content_object':co,'x':x,'y':y,'font':fname,'text':txt})
            rec={'page':page_no,'page_object':page_obj,'content_objects':content_refs,'blocks':blocks};out.append(rec)
            summary.append({'page':page_no,'object':page_obj,'blocks':len(blocks),'characters':sum(len(b['text']) for b in blocks),'image_only':not blocks})
        return out,summary


def main():
    ap=argparse.ArgumentParser(); ap.add_argument('pdf',type=Path); ap.add_argument('--out-dir',type=Path,required=True); args=ap.parse_args()
    args.out_dir.mkdir(parents=True,exist_ok=True); pdf=PDF(args.pdf); records,summary=pdf.extract()
    with (args.out_dir/'text-blocks.jsonl').open('w',encoding='utf-8') as f:
        for r in records: f.write(json.dumps(r,ensure_ascii=False)+'\n')
    with (args.out_dir/'pages.txt').open('w',encoding='utf-8') as f:
        for r in records:
            f.write(f"\n===== SOURCE PAGE {r['page']} (object {r['page_object']}) =====\n")
            blocks=sorted(r['blocks'],key=lambda z:(-(z['y'] if z['y'] is not None else -1e9),z['x'] if z['x'] is not None else -1e9))
            for b in blocks: f.write(b['text']+'\n')
    manifest={'source':str(args.pdf),'source_sha256':pdf.sha,'source_bytes':len(pdf.data),'pdf_version':re.search(rb'%PDF-([0-9.]+)',pdf.data).group(1).decode(),'encrypted':False,'page_count':len(records),'text_blocks':sum(x['blocks'] for x in summary),'text_characters':sum(x['characters'] for x in summary),'extractor':'stdlib-only PDF 1.5 xref/Flate/ToUnicode/embedded TrueType cmap; no external packages','limitations':['Page 1 is image-only; no OCR performed','No visual render review: no PDF renderer installed in workspace','Text extraction is block/coordinate preserving; layout order and diagram/formula fidelity need visual review'],'pages':summary}
    (args.out_dir/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({k:v for k,v in manifest.items() if k!='pages'},ensure_ascii=False,indent=2))
    print('page counts:',[(x['page'],x['blocks'],x['characters'],x['image_only']) for x in summary])

if __name__=='__main__': main()
