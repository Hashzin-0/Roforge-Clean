from PIL import Image
import numpy as np
import contourpy
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import RecordingPen
import unicodedata
from pathlib import Path
import sys

# Pass the directory containing the original user-provided ZIP files.
source = Path(sys.argv[1])
out = Path('public/fonts/section-titles')
out.mkdir(parents=True, exist_ok=True)
def simplify(points, eps):
    if len(points)<3: return points
    a,b=points[0],points[-1]
    d=b-a
    if np.dot(d,d)==0: dist=np.linalg.norm(points-a,axis=1)
    else:
        t=np.clip(((points-a)@d)/np.dot(d,d),0,1)
        dist=np.linalg.norm(points-(a+t[:,None]*d),axis=1)
    i=int(np.argmax(dist))
    if dist[i]<=eps:return points[[0,-1]]
    return np.concatenate([simplify(points[:i+1],eps)[:-1],simplify(points[i:],eps)])
def make(name, mask, rows):
    glyphs={}; metrics={}; cmap={}
    pen=TTGlyphPen(None);glyphs['.notdef']=pen.glyph();metrics['.notdef']=(500,0)
    pen=TTGlyphPen(None);glyphs['space']=pen.glyph();metrics['space']=(280,0);cmap[32]='space'
    idx=0
    for y1,y2,bounds in rows:
        for x1,x2 in zip(bounds,bounds[1:]):
            ch=chr(65+idx); idx+=1
            # Coordinates use the 1200x800 or 900x900 preview grid at 3x resolution.
            scale=mask.shape[1]/(900 if name=='Japanese' else 1200)
            tile=mask[round(y1*scale):round(y2*scale),round(x1*scale):round(x2*scale)]
            ys,xs=np.where(tile)
            if not len(xs):raise ValueError(ch)
            tile=tile[ys.min():ys.max()+1,xs.min():xs.max()+1]
            tile=np.pad(tile,2)
            h,w=tile.shape
            factor=720/(h-4)
            pen=TTGlyphPen(None)
            cg=contourpy.contour_generator(z=tile.astype(float),line_type='Separate')
            for line in cg.lines(.5):
                points=simplify(line,1.25)
                if len(points)<4:continue
                coords=[(round((x-2)*factor+35),round((h-2-y)*factor)) for x,y in points[:-1]]
                if len(set(coords))<3:continue
                pen.moveTo(coords[0])
                for p in coords[1:]:pen.lineTo(p)
                pen.closePath()
            glyphs[ch]=pen.glyph();metrics[ch]=(round((w-4)*factor+70),35)
            cmap[ord(ch)]=ch;cmap[ord(ch.lower())]=ch
    assert idx==26,idx
    accents={'\u0301':[(0,0),(95,110),(170,110),(52,0)],'\u0300':[(0,110),(75,110),(170,0),(118,0)],'\u0302':[(0,0),(75,95),(130,95),(205,0),(145,0),(102,45),(60,0)],'\u0303':[(0,15),(35,75),(80,85),(135,55),(180,85),(155,15),(110,10),(55,40)],'\u0327':[(45,0),(90,0),(65,-45),(105,-65),(80,-115),(5,-115),(25,-85),(60,-85),(65,-70),(25,-55)]}
    for cp in range(192,256):
        ch=chr(cp);n=unicodedata.normalize('NFD',ch)
        if len(n)!=2 or n[0].upper() not in glyphs or n[1] not in accents:continue
        letter=n[0].upper();pen=TTGlyphPen(None)
        glyphs[letter].draw(pen,None)
        width=metrics[letter][0];shape=accents[n[1]]
        ox=width//2-90;oy=0 if n[1]=='\u0327' else 755
        pen.moveTo((ox+shape[0][0],oy+shape[0][1]))
        for x,y in shape[1:]:pen.lineTo((ox+x,oy+y))
        pen.closePath()
        gn='uni%04X'%cp;glyphs[gn]=pen.glyph();metrics[gn]=metrics[letter];cmap[cp]=gn
    fb=FontBuilder(1000,isTTF=True)
    fb.setupGlyphOrder(list(glyphs));fb.setupCharacterMap(cmap);fb.setupGlyf(glyphs);fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=930,descent=-180)
    fb.setupNameTable({'familyName':'Roforge '+name,'styleName':'Regular','uniqueFontIdentifier':'Roforge-'+name,'fullName':'Roforge '+name,'psName':'Roforge-'+name})
    fb.setupOS2(sTypoAscender=930,sTypoDescender=-180,usWinAscent=930,usWinDescent=180)
    fb.setupPost();fb.setupMaxp();fb.save(out/(name.lower()+'.ttf'))
def mask_for(prefix,kind,size):
    path=next(source.glob(prefix+'*.zip'))
    import zipfile,io
    with zipfile.ZipFile(path) as z:
        im=Image.open(io.BytesIO(z.read(next(n for n in z.namelist() if n.endswith('.jpg'))))).convert('RGB')
    a=np.asarray(im.resize(size,Image.Resampling.LANCZOS))
    if kind=='dark':return a.mean(2)<110
    if kind=='white':return a[:,:,1]>140
    return (a[:,:,0]>100)&(a[:,:,1]<110)
make('Japanese',mask_for('font-japan','dark',(2700,2700)),[
 (50,185,[55,170,290,425,580,715,855]),(220,355,[50,165,300,435,580,720,850]),
 (385,525,[70,205,350,515,660,795]),(565,695,[100,225,375,525,665,800]),(720,850,[145,275,430,585,725])])
make('Horror',mask_for('horror-cartoon','red',(3600,2400)),[
 (450,520,[202,282,335,380,437,486,533,592,646,690,756,808,860,938,998]),
 (520,585,[238,298,347,414,476,530,588,645,705,783,855,911,995])])
make('Grunge',mask_for('hand-drawa','white',(3600,2400)),[
 (425,510,[170,235,316,384,462,516,568,628,688,726,785,857,927,1005]),
 (510,590,[175,230,282,344,405,485,558,628,686,752,826,885,950,1027])])
