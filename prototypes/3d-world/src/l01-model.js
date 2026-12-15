// Pure runtime geometry. The accepted design JSON is the only coordinate source.
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
export function stairProfile(edge, a, b) {
  const length = Math.hypot(b.x-a.x,b.z-a.z);
  if (edge.kind !== 'stairs') return [{start:0,end:length,y0:a.y,y1:b.y,kind:'flat'}];
  const count=edge.risers/edge.flights, run=(count-1)*edge.tread_m;
  const margin=(length-edge.flights*run-(edge.flights-1)*edge.landing_min_m)/2;
  if (margin < -1e-6 || !Number.isInteger(count)) throw new Error(`Invalid stairs ${edge.id}`);
  let s=Math.max(0,margin), y=a.y; const result=[];
  if(s>0)result.push({start:0,end:s,y0:y,y1:y,kind:'flat'});
  const dy=(b.y-a.y)/edge.flights;
  for(let i=0;i<edge.flights;i++){
    result.push({start:s,end:s+run,y0:y,y1:y+dy,kind:'flight',risers:count});s+=run;y+=dy;
    const end=i===edge.flights-1?length:s+edge.landing_min_m;
    if(end>s)result.push({start:s,end,y0:y,y1:y,kind:'flat'});s=end;
  }
  return result;
}
export function profileHeight(profile, distance) {
  const part=profile.find(p=>distance<=p.end+1e-8)||profile.at(-1);
  return part.y0+(part.y1-part.y0)*clamp((distance-part.start)/(part.end-part.start),0,1);
}
export function createLayoutModel(layout) {
  const nodes=new Map(layout.nodes.map(n=>[n.id,{...n}]));
  const edges=layout.edges.map(e=>{
    const a=nodes.get(e.a),b=nodes.get(e.b),length=Math.hypot(b.x-a.x,b.z-a.z);
    return {...e,a,b,length,ux:(b.x-a.x)/length,uz:(b.z-a.z)/length,profile:stairProfile(e,a,b)};
  });
  const project=(e,x,z)=>{
    const d=clamp((x-e.a.x)*e.ux+(z-e.a.z)*e.uz,0,e.length);
    return {d,distance:Math.hypot(x-e.a.x-e.ux*d,z-e.a.z-e.uz*d)};
  };
  const inside=(x,z,r)=>x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ;
  function heightAt(x,z) {
    if(!Number.isFinite(x)||!Number.isFinite(z)||!inside(x,z,layout.coordinate.bounds))return null;
    const bridge=layout.bridge;
    if(z>layout.water.minZ&&z<layout.water.maxZ&&Math.abs(x-bridge.center_x)>bridge.clear_width_m/2)return null;
    for(const building of layout.buildings){
      if(Math.abs(x-building.x)<building.w/2&&Math.abs(z-building.z)<building.d/2){
        if(!building.portal||Math.abs(x-layout.portal.center_x)>layout.portal.clear_width_m/2)return null;
      }
    }
    const heights=[];
    if(inside(x,z,layout.plaza))heights.push(layout.plaza.surface_y);
    for(const landing of bridge.landings)if(inside(x,z,landing))heights.push(landing.y);
    const stairs=[];
    for(const edge of edges){
      const p=project(edge,x,z);
      if(p.distance<=edge.width_m/2+1e-8){
        const raw=(x-edge.a.x)*edge.ux+(z-edge.a.z)*edge.uz;
        const h=profileHeight(edge.profile,p.d);heights.push(h);
        // Flat endpoint capsules must never replace an adjoining stair profile.
        if(edge.kind==='stairs'&&raw>=0&&raw<=edge.length)stairs.push(h);
      }
    }
    return stairs.length?Math.max(...stairs):heights.length?Math.max(...heights):null;
  }
  function canStand(x,z,r=layout.assumptions.player_radius_m){
    const y=heightAt(x,z);if(y===null)return false;
    for(let i=0;i<16;i++){
      const angle=i*Math.PI/8, h=heightAt(x+Math.cos(angle)*r,z+Math.sin(angle)*r);
      if(h===null||Math.abs(h-y)>.36)return false;
    }
    return true;
  }
  function move(position,dx,dz){
    if(![position.x,position.z,dx,dz].every(Number.isFinite))throw new TypeError('Nonfinite movement');
    // Substeps prevent tunnelling through closed regions, building walls or water.
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.1));
    if(steps>10000)throw new RangeError('Movement too large');
    let x=position.x,z=position.z,y=heightAt(x,z);
    if(y===null)throw new Error('Invalid player origin');
    const accept=(nx,nz)=>{const h=heightAt(nx,nz);return canStand(nx,nz)&&Math.abs(h-y)<=.25;};
    for(let i=0;i<steps;i++){
      const nx=x+dx/steps,nz=z+dz/steps;
      if(accept(nx,nz)){x=nx;z=nz;}
      else {if(accept(nx,z))x=nx;if(accept(x,nz))z=nz;}
      y=heightAt(x,z);
    }
    return {x,y,z};
  }
  function route(from,to){
    const queue=[from],prev=new Map([[from,null]]);
    for(let i=0;i<queue.length;i++){
      if(queue[i]===to)break;
      for(const e of edges){const n=e.a.id===queue[i]?e.b.id:e.b.id===queue[i]?e.a.id:null;if(n&&!prev.has(n)){prev.set(n,queue[i]);queue.push(n);}}
    }
    if(!prev.has(to))throw new Error(`No route: ${to}`);
    const ids=[];for(let n=to;n!==null;n=prev.get(n))ids.push(n);
    return ids.reverse().map(id=>({...nodes.get(id)}));
  }
  return {layout,nodes,edges,project,heightAt,canStand,move,route};
}
export function createJourney(model){
  const {layout}=model,spawn=model.nodes.get(layout.interaction_rules.return_node);
  const state={position:{x:spawn.x,y:spawn.y,z:spawn.z},elapsed:0,total:0,carried:0,returned:0,trips:0,away:false,lastMessage:'从广场出发，沿东侧主路下山。',distance:0};
  const herbs=layout.interaction_rules.herb_nodes.map(id=>({...model.nodes.get(id),readyAt:0,harvested:false}));
  function tick(dt,dx=0,dz=0){
    if(!Number.isFinite(dt)||dt<0||dt>.05+1e-9)throw new RangeError('Bounded simulation step required');
    const next=model.move(state.position,dx,dz);state.distance+=Math.hypot(next.x-state.position.x,next.z-state.position.z);state.position=next;state.elapsed+=dt;
    for(const h of herbs)if(h.harvested&&state.elapsed>=h.readyAt)h.harvested=false;
    const distance=Math.hypot(next.x-spawn.x,next.z-spawn.z);
    if(!state.away&&distance>8)state.away=true;
    if(state.away&&distance<=layout.interaction_rules.return_trigger_radius_m){
      state.away=false;state.returned+=state.carried;state.trips++;state.lastMessage=`已归宗 · 本次带回 ${state.carried} 株（原型计数，不发旧游戏奖励）`;state.carried=0;
    }
  }
  function interact(){
    const p=state.position,rules=layout.interaction_rules;
    const near=herbs.filter(h=>!h.harvested&&Math.hypot(h.x-p.x,h.z-p.z)<=rules.herb_trigger_radius_m).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
    if(near){near.harvested=true;near.readyAt=state.elapsed+22;state.total++;state.carried++;return state.lastMessage=`采得${near.label} · 22模拟秒后再生`;} 
    const service=rules.npc_service_nodes.map(id=>model.nodes.get(id)).find(n=>Math.hypot(n.x-p.x,n.z-p.z)<=rules.service_trigger_radius_m);
    return state.lastMessage=service?`${service.label} · 功能占位，未接入旧业务`:'附近没有成熟灵草或服务锚点。';
  }
  return {state,herbs,tick,interact};
}
