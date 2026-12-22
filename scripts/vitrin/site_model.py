# The surfaces of the site's own atlas, by part id.
import os,json,numpy as np
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public');SITE=json.load(open(ROOT+'/models/atlas.json'));PART={p['id']:p for p in SITE['parts']};_chunks={}
def surface(i):
    p=PART[i];b=_chunks.setdefault(p['chunk'],open(ROOT+SITE['chunks'][p['chunk']]['url'],'rb').read())
    return np.frombuffer(b,'<f4',p['vertexCount']*3,p['positions']).reshape(-1,3).astype(float),np.frombuffer(b,'<u4',p['indexCount'],p['indices']).reshape(-1,3).astype(np.int64)

def mirror(m):
    """x of the plane between the left and the right muscle. The face was brought in with the skull, whose middle is not quite at 0."""
    if not m.get('placed'):return 0.
    a,b=PART[m['left'][0]]['bounds'],PART[m['right'][0]]['bounds'];x=(a[0][0]+a[1][0]+b[0][0]+b[1][0])/4;return round(x,5) if abs(x)>2e-4 else 0.
def flip(m,v):
    v=v*[-1,1,1];v[:,0]+=2*mirror(m);return v
