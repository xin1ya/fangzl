import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { profileHeight } from './l01-model.js';

export function buildLayoutScene(model, {labels=true}={}) {
  const {layout,edges}=model,root=new THREE.Group();root.name='L0.1-core-greybox';
  const cameraBoxes=[],batches=new Map(),stats={buildings:0,visualRisers:0,bridgeLandings:0};
  const colors={terrain:0x647462,stone:0x8d9894,road:0xb3b3a0,rail:0x596e68,wall:0x9c9481,roof:0x364c50,closed:0x596469,water:0x478c95,gold:0xb9a46c};
  const materials=Object.fromEntries(Object.entries(colors).map(([key,color])=>[key,new THREE.MeshStandardMaterial({color,roughness:.92})]));
  function box(name,w,h,d,x,y,z,material='road',rotation=0,camera=false){
    if(![w,h,d,x,y,z,rotation].every(Number.isFinite)||w<=0||h<=0||d<=0)throw new Error(`Invalid mesh ${name}`);
    const g=new THREE.BoxGeometry(w,h,d);g.rotateY(rotation);g.translate(x,y,z);
    if(camera){g.computeBoundingBox();cameraBoxes.push(g.boundingBox.clone());}
    if(!batches.has(material))batches.set(material,[]);batches.get(material).push(g);
  }
  function label(text,x,y,z,color='#e6dfc4'){
    if(!labels)return;
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
    const c=canvas.getContext('2d');c.fillStyle='#152a27e6';c.fillRect(0,0,512,96);c.fillStyle=color;c.font='28px sans-serif';c.textAlign='center';c.fillText(text,256,60);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:true}));sprite.position.set(x,y,z);sprite.scale.set(10,1.875,1);root.add(sprite);
  }
  // Background terraces are not all walkable. Core surfaces and their visible
  // boundary rails define the accessible region; no interiors are opened.
  const n=id=>model.nodes.get(id),bounds=layout.coordinate.bounds,worldWidth=bounds.maxX-bounds.minX;
  const bands=[{z0:layout.water.maxZ,z1:bounds.maxZ,y:n('N01').y},{z0:n('N05').z,z1:layout.water.minZ,y:n('N04').y},{z0:n('N08').z,z1:n('N05').z,y:n('N05').y},{z0:n('N12').z,z1:n('N08').z,y:n('N08').y},{z0:n('N15').z,z1:n('N12').z,y:n('N12').y},{z0:n('N17').z,z1:n('N15').z,y:n('N15').y},{z0:bounds.minZ,z1:n('N17').z,y:n('N17').y}];
  for(const b of bands)box('terrain-terrace',worldWidth,b.y,b.z1-b.z0,0,b.y/2,(b.z0+b.z1)/2,'terrain');
  const streamDepth=layout.water.maxZ-layout.water.minZ,streamZ=(layout.water.maxZ+layout.water.minZ)/2;
  box('riverbed',worldWidth,1,streamDepth,0,.5,streamZ,'stone');box('stream',worldWidth,.08,streamDepth,0,layout.water.surface_y-.04,streamZ,'water');
  const plaza=layout.plaza;
  box('plaza',plaza.maxX-plaza.minX,.18,plaza.maxZ-plaza.minZ,(plaza.minX+plaza.maxX)/2,plaza.surface_y-.09,(plaza.minZ+plaza.maxZ)/2);
  for(const landing of layout.bridge.landings){box('bridge-landing',landing.maxX-landing.minX,.3,landing.maxZ-landing.minZ,(landing.minX+landing.maxX)/2,landing.y-.15,(landing.minZ+landing.maxZ)/2);stats.bridgeLandings++;}
  function segmentBox(edge,start,end,y){
    const mid=(start+end)/2;
    box(edge.id,edge.width_m,.18,end-start,edge.a.x+edge.ux*mid,y-.09,edge.a.z+edge.uz*mid,'road',Math.atan2(edge.ux,edge.uz));
  }
  for(const e of edges){
    for(const p of e.profile){
      if(p.kind==='flight'){
        for(let i=0;i<p.risers-1;i++)segmentBox(e,p.start+i*e.tread_m,p.start+(i+1)*e.tread_m,p.y0+(p.y1-p.y0)*(i+1)/p.risers);
        stats.visualRisers+=p.risers;
      }else segmentBox(e,p.start,p.end,p.y0);
    }
  }
  // Flat node discs close the capsule ends used by the walkway model.
  for(const node of model.nodes.values()){
    const radius=Math.max(...edges.filter(e=>e.a.id===node.id||e.b.id===node.id).map(e=>e.width_m/2));
    const g=new THREE.CircleGeometry(radius,48);g.rotateX(-Math.PI/2);g.translate(node.x,node.y,node.z);
    const position=g.attributes.position,indices=[];
    for(let i=0;i<g.index.count;i+=3){
      const tri=[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)];
      const x=tri.reduce((v,j)=>v+position.getX(j),0)/3,z=tri.reduce((v,j)=>v+position.getZ(j),0)/3;
      const overStairs=edges.some(e=>e.kind==='stairs'&&((x-e.a.x)*e.ux+(z-e.a.z)*e.uz)>1e-6&&((x-e.a.x)*e.ux+(z-e.a.z)*e.uz)<e.length-1e-6&&model.project(e,x,z).distance<e.width_m/2);
      if(!overStairs)indices.push(...tri);
    }
    g.setIndex(indices);batches.get('road').push(g);
  }
  // Visible rail fragments only where the union of walkways actually ends.
  // This avoids fences across junctions, the plaza, stair mouths and bridgeheads.
  for(const e of edges){
    const count=Math.ceil(e.length/.8),span=e.length/count;
    for(let i=0;i<count;i++)for(const side of [-1,1]){
      const d=(i+.5)*span,x=e.a.x+e.ux*d+e.uz*side*e.width_m/2,z=e.a.z+e.uz*d-e.ux*side*e.width_m/2;
      if(model.heightAt(x+e.uz*side*.2,z-e.ux*side*.2)!==null)continue;
      const y=profileHeight(e.profile,d),height=e.kind==='stairs'||e.kind==='bridge'?1.1:.45;
      box('core-boundary-rail',.12,.12,span,x,y+height,z,'rail',Math.atan2(e.ux,e.uz));
      if(i%4===0)box('boundary-post',.14,height,.14,x,y+height/2,z,'rail');
    }
  }
  // Plaza and bridgehead perimeter markers, leaving connected roads open.
  for(const region of [plaza,...layout.bridge.landings]){
    const y=region.surface_y??region.y;
    for(const axis of ['x','z'])for(const side of [-1,1]){
      const fixed=axis==='x'?(side<0?region.minX:region.maxX):(side<0?region.minZ:region.maxZ);
      const lo=axis==='x'?region.minZ:region.minX,hi=axis==='x'?region.maxZ:region.maxX;
      for(let v=lo+.4;v<hi;v+=.8){
        const x=axis==='x'?fixed:v,z=axis==='x'?v:fixed;
        if(model.heightAt(x+(axis==='x'?side*.2:0),z+(axis==='z'?side*.2:0))!==null)continue;
        box('platform-boundary',axis==='x'?.12:.8,.3,axis==='x'?.8:.12,x,y+.15,z,'rail');
      }
    }
  }
  for(const b of layout.buildings){
    stats.buildings++;const height=b.id==='qy_hall_upper'?10:b.tier==='C'?5:7;
    const support=Math.max(.7,b.base_y-(bands.find(band=>b.z>=band.z0&&b.z<=band.z1)?.y??0));
    box(`${b.id}-foundation`,b.w,support,b.d,b.x,b.base_y-support/2,b.z,'stone');
    if(b.portal){
      const opening=layout.portal.clear_width_m,side=(b.w-opening)/2,clear=layout.assumptions.gate_overhead_clearance_target_m;
      for(const sign of [-1,1])box(`${b.id}-pier`,side,clear,b.d,b.x+sign*(opening/2+side/2),b.base_y+clear/2,b.z,'wall',0,true);
      box(`${b.id}-lintel`,b.w,1.2,b.d,b.x,b.base_y+clear+.6,b.z,'roof',0,true);
      label('外山门 · 净口8m / 净高5m',b.x,b.base_y+7.8,b.z);
    }else{
      box(b.id,b.w,height,b.d,b.x,b.base_y+height/2,b.z,b.tier==='A'?'wall':'closed',0,true);
      box(`${b.id}-roof`,b.w+1.2,.8,b.d+1.2,b.x,b.base_y+height+.4,b.z,'roof',0,true);
      if(b.tier==='A')label(`${b.label} · 室内未开放`,b.x,b.base_y+height+2,b.z);
    }
  }
  for(const id of layout.interaction_rules.npc_service_nodes){const n=model.nodes.get(id);box('service-marker',.5,1.5,.5,n.x,n.y+.75,n.z,'gold');label(n.label,n.x,n.y+3,n.z);}
  for(const [key,geometries] of batches){
    const merged=mergeGeometries(geometries,false),mesh=new THREE.Mesh(merged,materials[key]);mesh.name=`L01-${key}`;root.add(mesh);for(const g of geometries)g.dispose();
  }
  // Full visible surface for camera height clearance, including nonwalkable terraces.
  function groundHeight(x,z){
    let y=bands.find(b=>z>=b.z0&&z<=b.z1)?.y??layout.water.surface_y;
    const h=model.heightAt(x,z);if(h!==null)y=Math.max(y,h);
    return y;
  }
  return {root,cameraBoxes,groundHeight,stats,materials};
}
