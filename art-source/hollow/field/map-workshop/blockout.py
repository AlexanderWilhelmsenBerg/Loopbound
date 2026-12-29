"""Blender background build. Arguments after -- are the game root and staging directory."""
import bpy
import json
import numpy as np
from pathlib import Path
import struct
import sys
import zlib

src = Path(__file__).resolve().parent
args = sys.argv[sys.argv.index("--")+1:]
game, staging = map(Path, args[:2])
rebuild = '--rebuild' in args
atlas = src/'Field-Atlas.blend'
field = game / 'field'
staging.mkdir(parents=True, exist_ok=True)
areas = json.loads((field/'areas.json').read_text('utf8'))
layout = json.loads((src/'layout.json').read_text('utf8'))
scenery = json.loads((field/'places/scenery.json').read_text('utf8'))['fields']
buildings = json.loads((src.parent/'bellhollow.json').read_text('utf8'))['buildings']
if rebuild:
    bpy.ops.wm.read_factory_settings(use_empty=True)
else:
    bpy.ops.wm.open_mainfile(filepath=str(atlas))
scene = bpy.context.scene
scene.unit_settings.scale_length = .025
bpy.context.preferences.filepaths.save_version = 0


def png(name, pixels):
    pixels = np.ascontiguousarray(pixels, np.uint8)
    h, w = pixels.shape[:2]
    def chunk(key, data):
        return struct.pack(">I", len(data))+key+data+struct.pack(">I", zlib.crc32(key+data))
    head = struct.pack(">IIBBBBB", w, h, 8, 2 if pixels.ndim == 3 else 0, 0, 0, 0)
    rows = b''.join(b'\0'+r.tobytes() for r in pixels)
    (staging/(name+'.png')).write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',head)
        +chunk(b'IDAT',zlib.compress(rows,6))+chunk(b'IEND',b''))


def raster(path):
    img = bpy.data.images.load(str(field/path))
    img.colorspace_settings.name = 'Non-Color'
    values = np.empty(img.size[0]*img.size[1]*4, dtype='f')
    img.pixels.foreach_get(values)
    result = np.rint(values.reshape((-1,img.size[0],4))[::-1,:,:3]*255).astype('uint8')
    bpy.data.images.remove(img)
    return result


def terrain(key, x, y):
    clamp = lambda p: np.clip(p,0.,1.)
    if key == 'village_bellhollow':
        return raster('places/village_bellhollow-height.png')[:,:,0].astype(float)
    swell = np.sin(x*.009+y*.005)*12+np.cos(y*.012-x*.004)*11
    t = clamp(.25+np.sin(y*.018+np.sin(x*.019)*.52))
    ledge = t*t*(3-2*t)-.5
    if key == 'bandit_camp':
        court = clamp((722-y)/209)*clamp((399-abs(x-1620))/142)
        return 22+court*31+(.37*swell+5*ledge)*(1-court)
    bank = np.where(x<2250,clamp((x-1990)/235),clamp((2950-x)/220))
    h = 68*bank*clamp(1-(abs(y-1360)-50)/150)
    h[(x>=2250)&(x<=2712)] = 0
    h = np.where(x<656,64*clamp((1112-y)/96),h)
    h = np.where((y<640)&(x<2000),84*clamp((480-y)/119),h)
    return 24+h+1.4*(swell*.41+6*ledge)


def obj(name, data=None):
    o = bpy.data.objects.new(name,data)
    collection.objects.link(o)
    o.location.x = origin
    return o


def mesh(name, verts, faces):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    return obj(name,data)


def material(o, path, address, uvs):
    img = bpy.data.images.load(str(path))
    img.filepath = '//'+address
    mat = bpy.data.materials.new(o.name)
    mat.use_nodes = True
    mat.node_tree.nodes.clear()
    nodes = mat.node_tree.nodes
    tex = nodes.new('ShaderNodeTexImage')
    tex.image = img
    tex.interpolation = 'Closest'
    tex.location.x = -360
    emit = nodes.new('ShaderNodeEmission')
    end = nodes.new('ShaderNodeOutputMaterial')
    end.location.x = 240
    mat.node_tree.links.new(tex.outputs['Color'], emit.inputs[0])
    mat.node_tree.links.new(emit.outputs[0], end.inputs[0])
    o.data.materials.append(mat)
    uv = o.data.uv_layers.new()
    indices = np.empty(len(o.data.loops),np.int32)
    o.data.loops.foreach_get('vertex_index',indices)
    uv.data.foreach_set('uv',np.asarray(uvs,dtype='f')[indices].ravel())


def poly(name, points, z, closed=False):
    if not rebuild:
        return collection.objects[name]
    curve = bpy.data.curves.new(name,'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = 1.45
    line = curve.splines.new('POLY')
    line.points.add(len(points)-1)
    for p,(x,y) in zip(line.points,points):
        p.co = (x,-y,z,1)
    line.use_cyclic_u = closed
    return obj(name,curve)


def project(o, ox=0, oy=0):
    return [(round(p.co.x+o.location.x-origin-ox),round(-oy-p.co.y-o.location.y))
            for p in o.data.splines[0].points]


def inside(points,x,y):
    hit = np.zeros(x.shape,bool)
    for (a,b),(c,d) in zip(points,points[1:]+points[:1]):
        if b!=d:
            hit ^= ((b>y)!=(d>y)) & (x < (c-a)*(y-b)/(d-b)+a)
    return hit


def distance(points,x,y):
    best = np.full(x.shape,1e6)
    for (a,b),(c,d) in zip(points,points[1:]):
        u,v = c-a,d-b
        t = np.clip(((x-a)*u+(y-b)*v)/(u*u+v*v),0.,1.)
        best = np.minimum(best,(x-a-u*t)**2+(y-b-v*t)**2)
    return np.sqrt(best)


def clearing(gate, trail, grid):
    name = trail['patch']
    plan = layout[name]
    ox,oy = trail['origin']
    dx,dy = plan['offset']
    w,h = trail['size']
    y,x = np.mgrid[:h,:w]
    def trace(layer,points,closed=True):
        shape = poly(name+' / '+layer,[(ox+i+(dx if closed else 0),oy+j) for i,j in points],112,closed)
        return project(shape,ox,oy)
    bank = inside(trace('footing',plan['walk']),x,y)
    wet = inside(trace('water',plan['pool']),x,y)
    path = trace('approach',plan['path'],False)
    start = areas["amulet_hollow"]["sites"][gate]
    assert [path[0][0]+ox,path[0][1]+oy] == start
    approaches[name] = [[i+ox,j+oy] for i,j in path]
    dist = distance(path,x,y)
    # The ribbon widens into hand-traced floor inside the painting.
    throat = y>=435 if name=='mere' else x<=342
    foot = bank | ((dist<22)&throat)
    for i,island in enumerate(plan.get('islands',[])):
        foot &= ~inside(trace('rock '+str(i),island),x,y)
    foot &= ~wet
    assert not (foot & wet).any()
    png(name+'-floor',foot*255)
    png(name+'-pool',wet*255)
    png(name+'-verge',np.where(throat,np.maximum(0,94-dist),0))
    # Raise the rock wall north of the cut. Boundary samples stay at grade.
    for u,v,r in plan['rim']:
        gy,gx = np.ogrid[:grid.shape[0],:grid.shape[1]]
        grid += r*np.maximum(0,1-((gx*4-ox-dx-u)**2+(gy*4-oy-v)**2)/100**2)**2
    if not rebuild: return
    patch = mesh(name+' / reference',[(ox+dx,-oy,105),(ox+dx,-oy-512,105),
        (ox+dx+768,-oy-512,105),(ox+dx+768,-oy,105)],[(0,1,2,3)])
    material(patch,src/(name+'.png'),name+'.png',[(0,1),(0,0),(1,0),(1,1)])


def blocks(key):
    verts,faces = [],[]
    def box(x,y,w,d,h):
        z = floor_at(x,y)
        n = len(verts)
        verts.extend([(x+a*w,-y+b*d,z+c*h) for c in (0,1)
            for a,b in [(-.5,0),(.5,0),(.5,1),(-.5,1)]])
        for f in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
            faces.append(tuple(n+i for i in f))
    if key=='village_bellhollow':
        for kind,x,y,scale in buildings:
            box(x,y,92*scale,50*scale,78*scale)
    for kind,x,y,*rest in scenery.get(key,[]):
        w,h = (rest+[24,32])[:2]
        if kind.startswith(('palisade','booth','wooden-bench','shipping','lantern')):
            box(x,y,w,12,h)
    if key=='bandit_camp':
        for site in ['tent','scroll','slips']:
            x,y = areas[key]['sites'][site]
            box(x,y-34,182 if site=='tent' else 143,88,104)
    if key=='amulet_hollow':
        box(1930,1282,204,131,226)
        box(2481,1382,462,44,68)
        box(1144,361,126,71,109)
    proxy = mesh(key+' / massing',verts,faces)
    proxy.display_type = 'WIRE'
    proxy.hide_render = True


def relief(key,grid,art):
    # 16 px sculpt cage with 4 px residual for the quay steps and other fine details.
    h,w = grid.shape
    rows,cols = np.mgrid[:h:4,:w:4]
    ny,nx = rows.shape
    xyz = np.stack([cols*4+2,-rows*4-2,grid[::4,::4]],2).reshape(-1,3)
    t = np.arange(ny*nx).reshape(ny,nx)[:-1,:-1].ravel()
    faces = np.stack([t,t+nx,t+nx+1,t+1],1)
    name = key+' / elevation'
    if rebuild:
        cage = mesh(name,xyz.tolist(),faces.tolist())
        material(cage,field/art,'../../../../games/hollow/field/'+art,
                 np.stack([xyz[:,0]/(w*4),1+xyz[:,1]/(h*4)],1))
    else:
        cage = collection.objects[name]
    def upsample(z):
        steps = np.arange(nx)*4
        wide = np.array([np.interp(np.arange(w),steps,r) for r in z.reshape(ny,nx)])
        return np.array([np.interp(np.arange(h),np.arange(ny)*4,c) for c in wide.T]).T
    residual = grid-upsample(xyz[:,2])
    points = np.empty(xyz.size,'f')
    cage.data.vertices.foreach_get('co',points)
    if not np.allclose(points.reshape(-1,3)[:,:2],xyz[:,:2]):
        raise ValueError("Sculpt the cage along Z only")
    bake = upsample(points[2::3])+residual
    png(key+'-relief',np.rint(np.clip(bake,0,255)))


def floor_at(x,y):
    return float(grid[min(max(int(y/4),0),grid.shape[0]-1),min(max(int(x/4),0),grid.shape[1]-1)])


manifest = {}
approaches = {}
for idx,(key,props) in enumerate(layout['props'].items()):
    origin = idx*4400
    home = key=='amulet_hollow'
    if rebuild:
        collection = bpy.data.collections.new(key)
        scene.collection.children.link(collection)
    else:
        collection = bpy.data.collections[key]
    area = areas[key]
    w,h = area.get('size',[3840,2304])
    y,x = np.mgrid[2:h:4,2:w:4]
    grid = terrain(key,x,y)
    for gate,trail in area.get('trails',{}).items():
        clearing(gate,trail,grid)
    art = 'ground.png' if home else 'places/'+key+'.webp'
    relief(key,grid,art)
    if rebuild: blocks(key)
    png(key+'-paint',raster(art)[2::4,2::4])
    mask = 'surfaces.png' if home else 'places/'+key+'-mask.png'
    png(key+'-mask',raster(mask)[2::4,2::4])
    if home:
        roads = json.loads((field/'roads.json').read_text('utf8')).items()
    else:
        roads = [(str(i),[r[0],*zip(r[1::2],r[2::2])]) for i,r in enumerate(area['roads'])]
    routes = np.zeros(grid.shape,np.uint8)
    for title,(radius,*line) in roads:
        if len(line)<2: continue
        road = poly(key+' / '+title,line,124)
        route = project(road)
        for (a,b),(c,d) in zip(route,route[1:]):
            for t in np.linspace(0,1,int(np.hypot(c-a,d-b)/2)+2):
                i,j = round((a+t*(c-a))/4),round((b+t*(d-b))/4)
                routes[max(0,j-1):j+1,max(0,i-1):i+1] = 255
    png(key+'-roads',routes)
    marks = []
    for sprite,site,dx,dy,*flags in props:
        x,y = area['sites'][site]
        name = sprite+' @ '+site
        if rebuild:
            pin = obj(name)
            pin.empty_display_type = 'SPHERE'
            pin.empty_display_size = 10
            pin.location = (origin+x+dx,-y-dy,floor_at(x+dx,y+dy)+12)
        else:
            pin = collection.objects[name]
        marks.append([sprite,round(pin.location.x-origin),round(-pin.location.y),*flags])
    manifest[key] = marks
    if not rebuild: continue
    data = bpy.data.cameras.new(key)
    data.type = 'ORTHO'
    data.ortho_scale = max(w,h)
    data.clip_end = 6000
    camera = obj(key+' / plan',data)
    camera.location = (origin+w/2,-h/2,4000)
    if home: scene.camera = camera

for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space = area.spaces.active
            space.clip_end = 30000
            space.shading.color_type = 'TEXTURE'
            space.region_3d.view_distance = 3300
            space.region_3d.view_location = (1900,-1152,0)
            space.region_3d.view_rotation = (1,0,0,0)
            space.region_3d.view_perspective = 'ORTHO'
scene.render.resolution_x = scene.render.resolution_y = 1536
(staging/'anchors.json').write_text(json.dumps(manifest,indent=1))
(field/'workshop/approaches.json').write_text(json.dumps(approaches,indent=1))
if rebuild:
    bpy.ops.wm.save_as_mainfile(filepath=str(atlas),compress=True,relative_remap=False)
