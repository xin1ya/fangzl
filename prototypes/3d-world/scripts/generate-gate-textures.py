"""Original deterministic tileable procedural PBR maps. No external photographs.
Requires Python 3, Pillow and NumPy; only used to rebuild the source asset.
"""
from pathlib import Path
import numpy as np
from PIL import Image
OUT=Path(__file__).resolve().parents[1]/'art-source/qy-gate-v01/textures'
OUT.mkdir(parents=True,exist_ok=True)
N=256;y,x=np.mgrid[0:N,0:N]/N;rng=np.random.default_rng(4312026)
def field(seed):
 r=np.random.default_rng(seed);v=np.zeros((N,N))
 for _ in range(24):
  a,b=r.integers(-12,13,size=2);v+=np.sin(2*np.pi*(a*x+b*y)+r.uniform(0,2*np.pi))/(1+a*a+b*b)**.6
 return (v-v.mean())/(v.std()+1e-8)
def save(kind,base,height,rough):
 color=np.uint8(np.clip(base,0,255));im=Image.fromarray(color,'RGB').quantize(colors=64);im.save(OUT/f'{kind}-color.png',optimize=True)
 dx=(np.roll(height,-1,1)-np.roll(height,1,1))*1.4;dy=(np.roll(height,-1,0)-np.roll(height,1,0))*1.4
 normal=np.stack([-dx,dy,np.ones_like(dx)],axis=-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
 Image.fromarray(np.uint8(np.clip((normal*.5+.5)*255,0,255)),'RGB').resize((128,128),Image.Resampling.LANCZOS).save(OUT/f'{kind}-normal.png',optimize=True)
 # glTF metallic-roughness: G=roughness, B=metalness(0), R unused.
 orm=np.zeros((N,N,3),dtype=np.uint8);orm[:,:,0]=255;orm[:,:,1]=np.uint8(np.clip(rough,0,1)*255)
 Image.fromarray(orm,'RGB').save(OUT/f'{kind}-rough.png',optimize=True)
n=field(21);fine=field(78)
warp=x+.012*np.sin(y*2*np.pi)+.01*np.sin(y*6*np.pi)
grain=(np.sin(2*np.pi*warp*35)+.4*np.sin(2*np.pi*warp*79)+.3*n)
wood=np.stack([84+4*grain+5*fine,60+3*grain+4*fine,39+2*grain+3*fine],axis=-1)
save('wood',wood,.055*grain,.82+.045*n)
stone=field(33);speck=field(84);base=np.stack([128+10*stone+3*speck,132+10*stone+3*speck,124+10*stone+3*speck],axis=-1)
save('stone',base,.55*stone+.2*speck,.91+.025*speck)
roof=field(97);base=np.stack([53+6*roof,65+7*roof,66+7*roof],axis=-1)
save('roof',base,.4*roof,.86+.035*roof)
print('Original maps:',sum(p.stat().st_size for p in OUT.glob('*.png')),'bytes')
