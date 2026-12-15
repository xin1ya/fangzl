// Standalone studies. No writes to game collision/navigation or accepted world layout.
export function selectLOD(distance,current='L0'){
 if(!Number.isFinite(distance)||distance<0)return 'L0';
 if(current==='L2')return distance<32?'L0':distance<65?'L1':'L2';
 if(current==='L1')return distance>75?'L2':distance<32?'L0':'L1';
 return distance>75?'L2':distance>40?'L1':'L0';
}
// Conservative swept upright agent AABB; not exact capsule narrow phase.
// Feet position input. Expanding each static box avoids tunnelling at large steps.
export function sweepAgent(start,end,boxes,radius=.45,height=1.78){
 if(radius<0||height<=0||![...start,...end,radius,height].every(Number.isFinite))throw new Error('invalid agent/segment');
 let fraction=1,hit=null;
 for(const box of boxes){const min=[box.min[0]-radius,box.min[1]-height,box.min[2]-radius],max=[box.max[0]+radius,box.max[1],box.max[2]+radius];let enter=0,exit=1,valid=true;
  for(let k=0;k<3;k++){const d=end[k]-start[k];if(Math.abs(d)<1e-12){if(start[k]<=min[k]||start[k]>=max[k]){valid=false;break;}}else{let a=(min[k]-start[k])/d,b=(max[k]-start[k])/d;if(a>b)[a,b]=[b,a];enter=Math.max(enter,a);exit=Math.min(exit,b);if(enter>exit){valid=false;break;}}}
  if(valid&&enter>=0&&enter<=fraction&&exit>=0){fraction=enter;hit=box.id;}
 }
 return {blocked:hit!==null,fraction,hit};
}
