"""Render the silent two-frame-per-second blocking pass with librsvg and FFmpeg."""
import argparse
import json
import subprocess
from pathlib import Path
from xml.sax.saxutils import escape

number = json.loads(Path(__file__).with_name('metadata.json').read_text())['number']

def ramp(t, a, b):
    p = min(1, max(0, (t-a)/(b-a)))
    return p*p*(3-2*p)

def label(x, y, s, size=12):
    return f'<text x="{x}" y="{y}" font-family="sans-serif" font-size="{size}" fill="#e8ebdc">{escape(s)}</text>'

def box(x, y, w, h, fill):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="2" fill="{fill}" stroke="#84979a"/>'

def frame(t):
    sections = [(0,'The shape of thought'), (15,'Sequence'), (33,'Adjacency'), (54,'Reversibility'), (75,'Multiplicity'), (96,'Partition'), (113,'Juxtaposition'), (142,'A grammar of composition'), (163,'The shape of thought')]
    heading = next(name for at,name in reversed(sections) if t>=at)
    u = t if t<163 else 142-111*ramp(t,165,168)+111*ramp(t,170,173)
    margin,reverse,tabs,page,spread = [ramp(u,a,b) for a,b in [(34,40),(55,62),(79,83),(97,102),(114,120)]]
    fold = ramp(u,135,137)-ramp(u,138,141)
    x,s = 30+146*spread-65*spread*fold, 1-.46*spread
    h = 51 + 172*ramp(u,15,25)
    pieces=[box(0,0,320,320,'#172127'), label(16,33,heading,19)]
    if spread:
        pieces.append(box(15,82,max(2,143*spread*(1-fold)),150,'#6d6956'))
        if spread*(1-fold)>.6: pieces.append(label(24,109,'Original studies'))
    pieces.append(f'<g transform="translate({x} 65) scale({s})">')
    pieces += [box(0,0,256,h,'#233437'),label(8,16,'Drawing notebook')]
    if page: pieces.append(box(5,22,246,190,'#263a3d'))
    entries=[('Practice steadies the hand',28,0),('Contour study',57,17),('Where?',87-58*margin,20),('Dated evidence',121-28*margin-64*reverse,23),('Original / Literal / Interpretive',155-28*margin-28*reverse,26)]
    for i,(name,y,start) in enumerate(entries):
        if u<start: continue
        bx=10+(144*margin if i==2 else 0)
        if i==3 and reverse==1: continue
        width=218-(98*margin if i==0 else 145*margin if i==2 else 0)
        if i==0 and 64<=u<=70: name='Dated evidence'
        if i==0 and u>=4 and margin<.3: name='Practice with a pencil steadies the hand'
        pieces+=[box(bx,y,width,24,['#30464a','#35464b','#655c43','#454550','#3f3d4b'][i]),label(bx+4,y+16,name,9)]
        if i==4 and 76<=u<82:
            for j,word in enumerate(['Literal','Interpretive']):
                pieces += [label(bx+4,y+36+(1-tabs)*j*17,word,9)]
    pieces.append('</g>')
    if 143<t<163: pieces.append(label(25,274,'Sequence   Margin   Turn   Tabs   Page   Spread',11))
    if t>=174: pieces=[box(0,0,320,320,'#172127'),label(98,155,'Mutable',33),label(71,196,'Same Thing. Many Forms.',16)]
    pieces.append(label(16,12,'Mutable OS / Concepts / '+number,7))
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320">'+''.join(pieces)+'</svg>').encode()

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('output', type=Path)
    p.add_argument('--ffmpeg',default='ffmpeg')
    args=p.parse_args()
    with subprocess.Popen([args.ffmpeg,'-v','error','-y','-f','image2pipe','-framerate','2','-c:v','png','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',str(args.output)],stdin=subprocess.PIPE) as encoder:
        for half in range(360):
            encoder.stdin.write(subprocess.check_output(['rsvg-convert'],input=frame(half/2)))
        encoder.stdin.close()
        if encoder.wait(): raise SystemExit('Encoding failed')
