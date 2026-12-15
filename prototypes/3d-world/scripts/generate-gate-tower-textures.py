"""Original seeded periodic PBR, v0.3. No external images. Python/Pillow/NumPy."""
from pathlib import Path
import numpy as np
from PIL import Image
OUT=Path(__file__).resolve().parents[1]/'art-source/qy-gate-v03/textures';OUT.mkdir(parents=True,exist_ok=True)
N=256;y,x=np.mgrid[0:N,0:N]/N

def field(seed,frequency=10):
 r=np.random.default_rng(seed);v=np.zeros((N,N))
 for _ in range(38):
  a,b=r.integers(-frequency,frequency+1,size=2)
  if a==b==0:continue
  v+=np.sin(2*np.pi*(a*x+b*y)+r.uniform(0,2*np.pi))/(1+a*a+b*b)**.65
 return (v-v.mean())/(v.std()+1e-8)

def save(kind,base,height,rough):
 Image.fromarray(np.uint8(np.clip(base,0,255))).quantize(colors=64).save(OUT/f'{kind}-color.png',optimize=True)
 dx=(np.roll(height,-1,1)-np.roll(height,1,1))*.7;dy=(np.roll(height,-1,0)-np.roll(height,1,0))*.7
 normal=np.stack([-dx,dy,np.ones_like(dx)],axis=-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
 Image.fromarray(np.uint8(np.clip((normal*.5+.5)*255,0,255))).resize((128,128),Image.Resampling.LANCZOS).save(OUT/f'{kind}-normal.png',optimize=True)
 orm=np.zeros((N,N,3),dtype=np.uint8);orm[:,:,0]=255;orm[:,:,1]=np.uint8(np.clip(rough,0,1)*255)
 Image.fromarray(orm).save(OUT/f'{kind}-rough.png',optimize=True)

# Nonuniform longitudinal fibers, wandering latewood and sparse grain breaks.
warp=x+.023*np.sin(y*2*np.pi)+.009*np.sin(y*6*np.pi+np.sin(x*2*np.pi))
phase=2*np.pi*warp
fiber=np.sin(phase*13+.55*np.sin(y*2*np.pi))+.35*np.sin(phase*37)+.22*np.sin(phase*71)
latewood=np.maximum(np.sin(phase*7+np.sin(y*4*np.pi))-.55,0)**2
weather=field(102,4);pores=field(408,45)
wood=np.stack([86+3.6*fiber-13*latewood+4*weather,44+3*fiber-10*latewood+4*weather,34+2*fiber-7*latewood+3.5*weather],axis=-1)
save('wood',wood,.065*fiber+.025*pores,.79+.035*weather+.025*latewood)
# Cut ends use a separate material rather than stretched longitudinal grain.
dx=np.sin(np.pi*(x-.5));dy=np.sin(np.pi*(y-.5));rad=np.sqrt(dx*dx+.86*dy*dy)
rings=np.sin(37*rad+field(809,3)*.4);endweather=field(15,7)
end=np.stack([91+4*rings+4*endweather,49+3*rings+3*endweather,38+2*rings+3*endweather],axis=-1)
save('endgrain',end,.09*rings,.86+.025*endweather)
# Subdued cut stone: reduce broad cloudy contrast, retain fine mineral variation.
stone=field(331,5);mineral=field(849,38);v=3.5*stone+2*mineral
save('stone',np.stack([137+v,138+v,128+v],axis=-1),.17*stone+.055*mineral,.92+.016*mineral)
roof=field(973,7);dust=field(228,24)
save('roof',np.stack([43+3*roof+1.5*dust,62+3*roof+1.5*dust,82+3*roof+1.5*dust],axis=-1),.15*roof+.035*dust,.78+.022*roof)
print('Original v0.3 maps:',sum(p.stat().st_size for p in OUT.glob('*.png')),'bytes')
