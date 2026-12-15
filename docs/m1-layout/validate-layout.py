"""Static DESIGN-DATA checks only. No game code, assets or player save is loaded.
Run locally: python validate-layout.py [layout.json]
The result is not collision/NavMesh, browser, FPS or real-device acceptance.
"""
from pathlib import Path
import sys,json,math,heapq,hashlib
p=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).with_name('layout.json')
d=json.loads(p.read_text(encoding='utf-8'));nodes={n['id']:n for n in d['nodes']};issues=[];checks={}
checks['node_ids_unique']=len(nodes)==len(d['nodes'])
checks['building_ids_unique']=len({b['id'] for b in d['buildings']})==len(d['buildings'])
checks['edge_ids_unique']=len({e['id'] for e in d['edges']})==len(d['edges'])
bounds=d['coordinate']['bounds'];graph={k:[] for k in nodes}
def segment_box(a,b,rect):
    t0,t1=0.,1.
    for name,lo,hi in [('x',rect[0],rect[1]),('z',rect[2],rect[3])]:
        v=b[name]-a[name]
        if abs(v)<1e-9:
            if a[name]<lo or a[name]>hi:return False
        else:
            l,h=(lo-a[name])/v,(hi-a[name])/v
            if l>h:l,h=h,l
            t0=max(t0,l);t1=min(t1,h)
            if t0>t1:return False
    return True
rects=[]
for b in d['buildings']:
    x0,x1=b['x']-b['w']/2,b['x']+b['w']/2;z0,z1=b['z']-b['d']/2,b['z']+b['d']/2
    if not(bounds['minX']<=x0<x1<=bounds['maxX'] and bounds['minZ']<=z0<z1<=bounds['maxZ']):issues.append('building out of bounds: '+b['id'])
    if b['portal']:
        c=d['portal']['center_x'];w=d['portal']['clear_width_m'];rects.extend([(b['id']+'-west',x0,c-w/2,z0,z1),(b['id']+'-east',c+w/2,x1,z0,z1)])
    else:rects.append((b['id'],x0,x1,z0,z1))
checks['footprint_bounds']=not issues
for n in nodes.values():
    if not all(math.isfinite(n[k]) for k in ['x','y','z']):issues.append('nonfinite node: '+n['id'])
    if not(bounds['minX']<=n['x']<=bounds['maxX'] and bounds['minZ']<=n['z']<=bounds['maxZ']):issues.append('node out of bounds: '+n['id'])
for i,b in enumerate(d['buildings']):
    for a in d['buildings'][i+1:]:
        if abs(b['x']-a['x'])<(b['w']+a['w'])/2 and abs(b['z']-a['z'])<(b['d']+a['d'])/2:issues.append('overlapping footprints: '+b['id']+'/'+a['id'])
for e in d['edges']:
    if e['a'] not in nodes or e['b'] not in nodes:issues.append('missing edge endpoint: '+e['id']);continue
    a,b=nodes[e['a']],nodes[e['b']];h=math.hypot(a['x']-b['x'],a['z']-b['z']);rise=abs(a['y']-b['y'])
    if abs(h-e['horizontal_m'])>.001 or abs(rise-e['rise_m'])>.001:issues.append('wrong length/rise: '+e['id'])
    if e['width_m']<4:issues.append('insufficient proposed width: '+e['id'])
    if e['kind']=='stairs':
        if abs(e['risers']*e['riser_m']-rise)>.001:issues.append('riser count mismatch: '+e['id'])
        if e['risers']/e['flights']>16:issues.append('too many risers per flight: '+e['id'])
        required=(e['risers']-e['flights'])*e['tread_m']+(e['flights']-1)*e['landing_min_m']
        if h+1e-9<required:issues.append('stairs and landings do not fit: '+e['id'])
    elif rise>1e-6:issues.append('unassigned height transition: '+e['id'])
    # A conservative square-buffer plan corridor; door opening explicitly cut out.
    margin=e['width_m']/2
    for label,x0,x1,z0,z1 in rects:
        if segment_box(a,b,[x0-margin,x1+margin,z0-margin,z1+margin]):issues.append('route corridor overlaps footprint: '+e['id']+'/'+label)
    w=d['water'];bridge=d['bridge']
    if segment_box(a,b,[bounds['minX'],bounds['maxX'],w['minZ'],w['maxZ']]):
        if e['kind']!='bridge':issues.append('non-bridge route crosses water: '+e['id'])
        if max(abs(a['x']-bridge['center_x']),abs(b['x']-bridge['center_x']))+e['width_m']/2>bridge['clear_width_m']/2+1e-9:issues.append('route wider than bridge: '+e['id'])
        if abs(a['y']-bridge['deck_y'])>.001 or abs(b['y']-bridge['deck_y'])>.001:issues.append('bridge elevation mismatch')
    graph[e['a']].append((e['b'],h,e));graph[e['b']].append((e['a'],h,e))
def shortest(start):
    dist={start:0};parent={};q=[(0,start)]
    while q:
        cost,n=heapq.heappop(q)
        if cost>dist[n]:continue
        for other,length,e in graph[n]:
            new=cost+length
            if new<dist.get(other,float('inf')):dist[other]=new;parent[other]=(n,e);heapq.heappush(q,(new,other))
    return dist,parent
dist,parent=shortest('N10');checks['graph_connected_from_spawn']=len(dist)==len(nodes)
routes=[]
for end in d['interaction_rules']['herb_nodes']:
    cur=end;path=[];seq=[cur];risers=0
    while cur!='N10' and cur in parent:
        prev,e=parent[cur];path.append(e);risers+=e.get('risers',0);seq.append(prev);cur=prev
    checks[end+'_reachable_in_design_graph']=cur=='N10'
    checks[end+'_uses_bridge']=any(e['kind']=='bridge' for e in path)
    n=nodes[end]
    checks[end+'_on_south_bank']=n['z']>d['water']['maxZ']
    routes.append({'target':end,'one_way_horizontal_m':round(dist.get(end,0),2),'roundtrip_horizontal_m':round(dist.get(end,0)*2,2),'roundtrip_stair_risers':risers*2,'nodes':list(reversed(seq))})
checks['landing_dimensions_and_elevation']=all(l['maxX']-l['minX']>=8 and l['maxZ']-l['minZ']>=8 and abs(l['y']-d['bridge']['deck_y'])<.001 for l in d['bridge']['landings'])
checks['landings_outside_water']=all(l['maxZ']<=d['water']['minZ'] or l['minZ']>=d['water']['maxZ'] for l in d['bridge']['landings'])
checks['geometry_and_stair_constraints']=not issues
report={'status':'PASS' if all(checks.values()) else 'FAIL','scope':'static proposed layout data only, not game or user acceptance','layout_sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'checks':checks,'issues':issues,'counts':{'nodes':len(nodes),'edges':len(d['edges']),'buildings':len(d['buildings'])},'resource_routes':routes,'limitations':['no actual terrain, trees, NPC colliders or NavMesh','no stair traversal or camera sweep','no user approval, performance, device or gameplay timing evidence']}
print(json.dumps(report,ensure_ascii=False,indent=2))
raise SystemExit(0 if report['status']=='PASS' else 1)
