"""Reconstruct weighted, closed meshes from eight registered Aseprite silhouettes.

All fits are in field pixels in the WalkStart contact pose. The inverse of
the actual weighted deformation returns each surface to armature rest space.
No earlier character geometry or external Python modules are needed.
"""
from pathlib import Path
import bpy
import bmesh
from mathutils import Matrix
import numpy as np

HERE=Path(__file__).resolve().parent
TILT=np.radians(22)
YAWS=np.arange(8)*(-np.pi/4)+np.pi
C,S=np.cos(YAWS),np.sin(YAWS)
ORIGIN=np.array([32.,56.])
UP=np.cos(TILT)
DEPTH=np.sin(TILT)
CAM=np.stack([np.stack((C,-S,C*0),1),
              np.stack((-DEPTH*S,-DEPTH*C,-UP+C*0),1)],1)
NAMES=("Kestrel","Wren")


def load(i):
    im=bpy.data.images.load(str(HERE/(NAMES[i]+"-profiles.png")),check_existing=False)
    rgba=np.empty(256*512*4,'f')
    im.pixels.foreach_get(rgba)
    bpy.data.images.remove(im)
    # Top-down, then layer, heading, scanline and column.
    a=np.rint(rgba.reshape(256,512,4)[::-1]*255).astype(np.uint8)
    a=a.reshape(4,64,8,64,4).swapaxes(1,2).copy()
    a[1]=np.where(a[2,:,:,:,3:4]>0,a[2],a[1])
    return a


def distance(mask):
    # Signed chamfer distance. All sheets have a substantial clear border.
    v=np.where(mask,99.,0.)
    for _ in range(16):
        prev=v
        v=np.minimum(prev,np.minimum.reduce([np.roll(prev,j,k) for k in (1,2) for j in (-1,1)])+1.)
        v=np.minimum(v,np.minimum.reduce([np.roll(prev,(a,b),(1,2)) for a in (-1,1) for b in (-1,1)])+1.4142)
    return v


def signed(mask):
    return distance(mask)-distance(~mask)-np.where(mask,.5,-.5)


def trace(field,p):
    # Eight orthographic projections, with bilinear subpixel distances.
    x,y,z=p
    values=[]
    for h in range(8):
        u=np.clip(31.5+C[h]*x-S[h]*y,0,62.999)
        v=np.clip(55.5-DEPTH*(S[h]*x+C[h]*y)-UP*z,0,62.999)
        a,b=u.astype(int),v.astype(int)
        fx,fy=u-a,v-b
        m=field[h]
        values.append((1-fy)*((1-fx)*m[b,a]+fx*m[b,a+1])+
                      fy*((1-fx)*m[b+1,a]+fx*m[b+1,a+1]))
    # One painted direction may exaggerate a spike or tuck a shoulder in.
    # Let the next two tightest profiles share the silhouette decision.
    v=np.partition(np.stack(values,0),2,axis=0)
    return .53*np.minimum(v[0],v[1])+.29*np.maximum(v[0],v[1])+.18*v[2]


def largest(f):
    inside=f>0.
    pos=np.unravel_index(np.argmax(f),f.shape)
    keep=np.zeros_like(inside)
    keep[pos]=True
    for _ in range(sum(inside.shape)):
        expanded=keep.copy()
        for axis in range(3):
            expanded|=np.roll(keep,1,axis)|np.roll(keep,-1,axis)
        expanded&=inside
        if np.array_equal(keep,expanded): break
        keep=expanded
    f[inside&~keep]=-.12
    return f


def resolve_saddles(f):
    # A quad whose two diagonal corners are the only solid corners gives
    # four faces sharing a single dual edge. Join those tiny gaps before
    # extracting the surface. The operation only adds occupied samples.
    for _ in range(12):
        changed=False
        for a in range(3):
            v=np.moveaxis(f,a,0)
            s=v>0
            nw,ne,sw,se=s[:,:-1,:-1],s[:,:-1,1:],s[:,1:,:-1],s[:,1:,1:]
            conflict=(nw==se)&(ne==sw)&(nw!=ne)
            if not conflict.any(): continue
            changed=True
            for row in (0,1):
                for col in (0,1):
                    block=v[:,row:row+conflict.shape[1],col:col+conflict.shape[2]]
                    block[conflict]=np.maximum(.08,block[conflict])
        # Two components may also touch at a single dual vertex when the
        # only interior (or exterior) samples are opposite cube corners.
        solid=f>0
        octants=[solid[x:x+f.shape[0]-1,y:y+f.shape[1]-1,z:z+f.shape[2]-1]
                 for x in (0,1) for y in (0,1) for z in (0,1)]
        count=sum(a.astype(np.int8) for a in octants)
        for k in range(4):
            a,b=octants[k],octants[7-k]
            bad=((count==2)&a&b)|((count==6)&~a&~b)
            if bad.any():
                changed=True
                for x,y,z in np.transpose(np.where(bad)):
                    cube=f[x:x+2,y:y+2,z:z+2]
                    cube[:]=np.maximum(.08,cube)
        if not changed: return
    raise ValueError("Could not close profile surface")


def surface(p,f,step):
    # Surface nets. Put one vertex at the mean of all edge intersections
    # in a boundary cube. A crossing grid edge then gives one oriented quad.
    for a in range(3):
        for end in (0,-1):
            plane=[slice(None)]*3
            plane[a]=end
            f[tuple(plane)]=-2.
    f=largest(f)
    resolve_saddles(f)
    shape=tuple(np.array(f.shape)-1)
    accum=np.zeros(shape+(4,))
    edges=[]
    for a in range(3):
        side=(a+1)%3
        top=(a+2)%3
        begin=[slice(None)]*3
        begin[a]=slice(None,-1)
        v0=f[tuple(begin)]
        begin[a]=slice(1,None)
        v1=f[tuple(begin)]
        loc=np.array(np.where((v0>0)!=(v1>0))).T
        r=tuple(loc.T)
        t=v0[r]/(v0[r]-v1[r])
        xyz=loc.astype(float)
        xyz[:,a]+=t
        corners=np.eye(3,dtype=int)[[side,top]]
        around=np.array([[0,0,0],-corners[0],-corners.sum(0),-corners[1]])
        cells=loc[:,None,:]+around
        cells[v0[r]<0]=cells[v0[r]<0,::-1]
        edges.append(cells)
        for delta in around:
            accum[tuple((loc+delta).T)]+=np.column_stack((xyz,np.ones(len(xyz))))
    active=accum[:,:,:,3]>0
    ids=np.zeros(shape,int)
    ids[active]=np.arange(active.sum())
    coords=accum[active]
    verts=coords[:,:3]/coords[:,3:]*step+np.asarray([a.min() for a in p])
    faces=ids[tuple(np.concatenate(edges,0).transpose(2,0,1))]
    for _ in range(2):
        ids=faces.ravel()
        neighbours=np.roll(faces,1,axis=1).ravel()
        total=np.bincount(ids)
        mean=np.stack([np.bincount(ids,weights=dim[neighbours])/total for dim in verts.T],axis=1)
        verts=.44*verts+.56*mean
    return verts,faces


def grid(box,step):
    return np.meshgrid(*(np.arange(a,b+.1,step) for a,b in box),indexing='ij',sparse=True)


def ramp(v,a,b):
    return np.clip((v-a)/(b-a),0.,1.)


def torso_weights(pts):
    x,y,z=pts.T
    neck=ramp(z,32,35)
    chest=ramp(z,23,29)
    spine=ramp(z,19,24)
    return {"Neck":neck,"Chest":chest-neck,"Spine":spine-chest,"Hips":1-spine}


def normalise(v):
    return v/np.maximum(np.linalg.norm(v,axis=1)[:,None],1e-7)


def sample_uv(p,heading):
    return np.einsum('nab,nb->na',CAM[heading],p)+ORIGIN


def hair_volume(p,f,head,i):
    # Frontal skin pixels mark the recessed brow below the fringe. Limit
    # the cut to the front hemisphere so it cannot echo on the back.
    x,y,z=p
    r,g,b,a=head[4].transpose(2,0,1)
    cheek=(r>190)&(g>108)&(a>0)
    # Fill small holes (eyes) before easing the boundary at the temples.
    mask=distance(~cheek[None])[0]<1.5
    skin=signed(mask[None])[0]
    u=np.clip((32+x).astype(int),0,63)
    v=np.clip((56-UP*z-DEPTH*y).astype(int),0,63)
    f-=ramp(-y,4,8)*ramp(skin[v,u],-.8,2)*1.15*ramp(z,34,39)
    # The painted profiles have several thin tips outside the intersection
    # of the views. Loft these ridges from the crown to the traced endpoints.
    def tuft(start,end,radius):
        delta=np.subtract(end,start)
        local=[axis-c for axis,c in zip(p,start)]
        t=np.clip(sum(a*d for a,d in zip(local,delta))/np.dot(delta,delta),0,1)
        r=np.sqrt(sum((a-d*t)**2 for a,d in zip(local,delta)))
        return radius*(1-t)+.32-r
    if not i:
        for s in (-1,1):
            for k in (0,1):
                f=np.maximum(f,tuft((s*6,2,43+k*4),(s*(13.6-k*2.8),6,44+k*4.4),3.2))
                f=np.maximum(f,tuft((s*4,6,42+k*4),(s*5,13.5-k*1.75,43.5+k*4),3.0))
        f=np.maximum(f,tuft((6,-6,47),(9,-11.5,49.7),3.1))
        f=np.maximum(f,tuft((1,0,50),(-4,0,54.5),2.8))
    else:
        for s in (-1,1):
            f=np.maximum(f,tuft((s*8,-3,45),(s*14,-5,38),3.3))
            f=np.maximum(f,tuft((s*3,2,50),(s*7,0,54),3.5))
    return f


def fit(body,head,i):
    # Dense head and body volumes are carved separately because the arms
    # and scarf hide part of the tunic when the reference is composited.
    inc=.67
    p=grid([(-18,18),(-19,18),(25,60)],inc)
    x,y,z=p
    f=hair_volume(p,trace(signed(head[...,3]>0),p)+.52,head,i)
    v,q=surface(p,f,inc)
    yield "Crown and face",v,q,{"Head":1-ramp(v[:,2],46,53)*.76,
                               "Crest":ramp(v[:,2],46,53)*.76},"head"
    p=grid([(-16,16),(-12,10),(-4,41)],inc)
    x,y,z=p
    f=trace(signed(body[...,3]>0),p)+.22
    # Cut away the free scarf tail. It has its own longitudinal chain.
    f=np.minimum(f,5.65-y)
    f=np.minimum(f,z-.06)
    division=6.26+.14*np.clip(z-23,0,7)
    # Preserve a shallow overlap at each socket for animation.
    torso=np.minimum(np.minimum(f,division+.72-np.abs(x)),z-16.9)
    v,q=surface(p,torso,inc)
    yield "Tunic",v,q,torso_weights(v),"body"
    for s,suffix in ((1,".L"),(-1,".R")):
        ax=s*x
        arm=np.minimum(np.minimum(f,ax-division+.73),z-15.75)
        radius=3.66-.80*np.exp(-((z-20)/2.1)**2)-.61*ramp(18-z,0,2)
        arm=np.minimum(arm,radius-np.sqrt((ax-9.)**2+.73*(y+.45)**2))
        v,q=surface(p,arm,inc)
        upper=ramp(v[:,2],22.8,26.4)
        hand=1-ramp(v[:,2],17,20)
        yield "Sleeve"+suffix,v,q,{"UpperArm"+suffix:upper,"LowerArm"+suffix:1-upper-hand,
                                 "Hand"+suffix:hand},"arm"
        leg=np.minimum(np.minimum(f,ax-.02),20.4-z)
        leg=np.minimum(leg,3.61-np.sqrt((ax-3.1)**2+.38*(y+1.55)**2))
        v,q=surface(p,leg,inc)
        upper=ramp(v[:,2],10.,13.8)
        foot=1-ramp(v[:,2],2.6,5.1)
        yield "Boot"+suffix,v,q,{"UpperLeg"+suffix:upper,"LowerLeg"+suffix:1-upper-foot,
                                 "Foot"+suffix:foot},"leg"

def dye(a):
    # Extend border colours into the seam margin, never cut holes into
    # geometry with texture alpha. Fully opaque geometry from every side.
    art=a.copy()
    for _ in range(13):
        prev=art.copy()
        for k in (1,2):
            for shift in (1,-1):
                neighbour=np.roll(prev,shift,k)
                clear=(art[...,3]==0)&(neighbour[...,3]>0)
                art[clear]=neighbour[clear]
    art[...,3]=255
    return art


def sleeve(art,i):
    # In the gathered pose the diagonal drawings occlude the wrists.
    # Continue the sleeve and gauntlet motifs under the satchel and belt.
    palette=["211429","172535","195064","207784","49a1a1","ffe2a0",
             "efad4e","b76530","874129","542538","351c31","ec995f"]
    pixels=["aa11111a","a111212a","a122321a","a1234321","12234321",
            "12333321","12333321","12222211","01111110","76555567",
            "88766778","987bb789","9877b789","98777889","aa99999a",
            "a999889a","a976667a","a988889a","0a9999a0","00aaaa00"]
    if i:
        pixels[9:11]=["77655677","98877889"]
        pixels[13:16]=["a9877789","a988889a","aa99889a"]
    colors=np.array([list(bytes.fromhex(h)) for h in palette],np.uint8)
    art[2,1,16:36,8:16,:3]=colors[[[int(c,16) for c in r] for r in pixels]]


def material(name,art):
    pic=bpy.data.images.new(name+" • woven colours",512,256,alpha=False)
    image=art.swapaxes(1,2).reshape(256,512,4)[::-1]
    pic.pixels.foreach_set((image.astype('f')/255.).ravel())
    pic.pack()
    mat=bpy.data.materials.new(name+" • field palette")
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    nodes.clear()
    tex=nodes.new("ShaderNodeTexImage")
    tex.image=pic
    tex.interpolation='Closest'
    tex.location=(-390,0)
    em=nodes.new("ShaderNodeEmission")
    out=nodes.new("ShaderNodeOutputMaterial")
    out.location=(248,0)
    mat.node_tree.links.new(tex.outputs['Color'],em.inputs[0])
    mat.node_tree.links.new(em.outputs[0],out.inputs[0])
    return mat


def sector(p,kind):
    x,y,z=p.T
    if kind=='arm':
        x=x-9*np.sign(x)
        y=y+.7
    elif kind=='leg':
        x=x-3.04*np.sign(x)
        y=y+1.2
    elif kind=='head':
        y=y+1.3
    angle=np.arctan2(x,-y)
    direction=np.mod(np.rint(angle*4/np.pi).astype(int)+4,8)
    if kind=='head':
        direction=np.where((np.abs(x)<10.0)&(y<0),4,direction)
        direction=np.where((np.abs(x)<6)&(y>=0),0,direction)
    return direction


def unpose(arm,positions,weights):
    # Invert the weighted transforms, preserving each contact instead of
    # treating the bent reference arms as if they were in bind position.
    matrices=np.zeros((len(positions),3,4))
    for key,values in weights.items():
        bone=arm.pose.bones[key]
        m=bone.matrix@bone.bone.matrix_local.inverted()
        matrices+=values[:,None,None]*np.array(m)[:3]
    return np.linalg.solve(matrices[:,:,:3],(positions/32-matrices[:,:,3])[...,None])[...,0]


def attach(arm,mat,art,name,v,q,weights,kind,uv_override=None):
    mesh=bpy.data.meshes.new(name)
    verts=unpose(arm,v,weights)
    mesh.from_pydata(verts.tolist(),[],q.tolist())
    mesh.update()
    assert not mesh.validate(),name
    test=bmesh.new()
    test.from_mesh(mesh)
    assert all(e.is_manifold for e in test.edges),name
    assert all(v.is_manifold for v in test.verts),name
    test.free()
    mesh.polygons.foreach_set("use_smooth",np.ones(len(q),bool))
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent=arm
    ob.modifiers.new("Motion","ARMATURE").object=arm
    for key,values in weights.items():
        g=ob.vertex_groups.new(name=key)
        for j in np.nonzero(values>0)[0]:
            g.add([int(j)],float(values[j]),'REPLACE')
    n=q.shape[1]
    if uv_override is None:
        region=0 if kind=="head" else 1
        face_centres=v[q].mean(axis=1)
        # A permanent patch per surface, independent of the camera.
        h=sector(face_centres,kind)
        direction=np.repeat(h,n)
        uv=sample_uv(v[q.ravel()],direction)
        if kind=="arm":
            # Wrap the uncovered sleeve motif around both gauntlets.
            x,y,z=v[q.ravel()].T
            uv[:,0]=64+12+np.clip((abs(x)-10.1)*.96-.14*(y+.5),-3.8,3.8)
            uv[:,1]=128+16+np.clip(34.5-z-.2*y,.2,19.8)
        else:
            uv+=np.column_stack((direction*64,np.full(len(direction),64*region)))
    else:
        uv=uv_override[q.ravel()]
    uv=uv/np.array([512,256])
    uv[:,1]=1-uv[:,1]
    layer=mesh.uv_layers.new(name='Field paint')
    layer.data.foreach_set('uv',uv.astype('f').ravel())
    # Coordinates in the actual sculpted contact, before inverse skinning.
    if uv_override is None and kind!="arm":
        pos=mesh.attributes.new('Guide position','FLOAT_VECTOR','POINT')
        pos.data.foreach_set('vector',v.astype('f').ravel())
        ob["Profile row"]=region
        # Preserve the third coordinate for Godot. The UV0 cell identifies
        # the orthographic basis. UV1.x is depth along its optical axis.
        p=v[q.ravel()]
        depth=np.einsum('ij,ij->i',p,np.cross(CAM[direction,1],CAM[direction,0]))
        spare=mesh.uv_layers.new(name="Field depth")
        spare.data.foreach_set('uv',np.column_stack((.5+depth/128,np.ones(len(p))*.5)).astype('f').ravel())
        mesh.uv_layers.active_index=0
        mesh.uv_layers[0].active_render=True
    # Vertex colours for the ensemble's solid viewport alongside its NPCs.
    image=art.swapaxes(1,2).reshape(256,512,4)
    px=image[np.clip(((1-uv[:,1])*256).astype(int),0,255),
             np.clip((uv[:,0]*512).astype(int),0,511)]
    col=mesh.color_attributes.new(name="Palette",type="BYTE_COLOR",domain="CORNER")
    col.data.foreach_set("color_srgb",(px.astype('f')/255).ravel())
    mesh.materials.append(mat)
    return ob


# Sweep the traced contours of the two freely hanging parts in 3D.
# Each closed ring has both a profile and a rear radius.
def sweep(centres,widths,depths,direction):
    n=12
    t=np.linspace(0,np.pi*2,n,endpoint=False)[:,None]
    e=normalise(np.gradient(centres,axis=0))
    a=normalise(np.cross(e,[0.,1.,0.] if direction=='braid' else [1.,0.,0.]))
    b=normalise(np.cross(e,a))
    pts=centres[:,None,:]+(np.cos(t)*a[:,None,:]*widths[:,None,None]+
                           np.sin(t)*b[:,None,:]*depths[:,None,None])
    pts=pts.reshape(-1,3)
    faces=[]
    for row in range(len(centres)-1):
        base=row*n
        for col in range(n):
            nxt=(col+1)%n
            faces.append((base+col,base+nxt,base+n+nxt,base+n+col))
    last=(len(centres)-1)*n
    for j in range(1,n//2):
        faces.append((0,2*j+1,2*j,2*j-1))
        faces.append((last,last+2*j-1,last+2*j,last+2*j+1))
    return pts,np.array(faces),n


def scarf(arm,i):
    chain=[arm.pose.bones["Scarf"+str(j)] for j in range(6)]
    t=np.linspace(0,6,25)
    pts=[]
    for j in t:
        seg=chain[min(5,int(j))]
        pts.append(np.array(seg.head.lerp(seg.tail,float(j-min(5,int(j)))))*32.)
    pts=np.array(pts)
    thickness=np.interp(t,[0,1,3,5.6,6],[2.1,2.3,2.,1.6,.25])
    verts,faces,n=sweep(pts,thickness,thickness*.56,"scarf")
    index=np.repeat(np.clip(t-.5,0,5),n)
    weights={"Scarf"+str(j):np.maximum(0,1-np.abs(index-j)) for j in range(6)}
    angle=np.tile(np.linspace(0,np.pi*2,n,endpoint=False),len(pts))
    uv=np.column_stack((10+np.repeat(t,n)*6,150+3.42*np.cos(angle)))
    return verts,faces,weights,uv


def plait(row):
    # Walk along the painted plait in the rear and side views. Its dark
    # outline, changing widths, centreline and tie are authored per cell.
    def span(d):
        y,x=np.nonzero(row[d,:,:,3])
        return [(k,min(x[y==k]),max(x[y==k])+1) for k in range(min(y),max(y)+1) if (y==k).any()]
    rear=span(0)
    side=span(2)
    pts=[]
    widths=[]
    uv=[]
    for j,(v,l,r) in enumerate(rear):
        _,a,b=side[round((len(side)-1)*j/(len(rear)-1))]
        x=32-(l+r)/2.
        y=32-(a+b)/2.
        z=(56-v-.5+DEPTH*y)/UP
        pts.append([x,y,z])
        widths.append((r-l)*.475)
    pts=np.asarray(pts)
    pts[:,1]+=2.6
    pts[0]=[6.,5.,47.]
    pts[1]=(pts[0]+pts[2])/2
    widths=np.asarray(widths)
    widths[0]=.65
    widths[-1]=.25
    v,q,n=sweep(pts,widths,widths*.86,'braid')
    uv=sample_uv(v,np.zeros(len(v),int))
    uv[:,1]+=192
    mix=np.repeat(np.linspace(0,1,len(rear)),n)
    return v,q,{"Head":1-mix,"Crest":mix},uv


def build(arm,i):
    name=NAMES[i]
    sheets=load(i)
    art=np.stack([dye(row) for row in sheets])
    # Reserve a strip for the wind tail, isolated from the tunic behind it.
    stripe=(["481931","9b2531","d82d35","f14936","fc7446","f14936","a92931","621932"],
            ["211530","153245","195160","1d7884","52afa2","27929b","195160","163147"])[i]
    for j,c in enumerate(stripe):
        art[2,0,18+j,:,:3]=list(bytes.fromhex(c))
    art[2,0,18:26,42:44,:3]=[248,179,72]
    sleeve(art,i)
    mat=material(name,art)
    act=bpy.data.actions["WalkStart"]
    arm.animation_data_create()
    arm.animation_data.action=act
    arm.animation_data.action_slot=act.slots[0]
    bpy.context.scene.frame_set(0)
    bpy.context.view_layer.update()
    pieces=[]
    for key,v,q,w,kind in fit(sheets[1],sheets[0],i):
        pieces.append(attach(arm,mat,art,name+" • "+key,v,q,w,kind))
    v,q,w,uv=scarf(arm,i)
    pieces.append(attach(arm,mat,art,name+" • Wind tail",v,q,w,"scarf",uv))
    if i:
        v,q,w,uv=plait(sheets[3])
        pieces.append(attach(arm,mat,art,name+" • Plait",v,q,w,"braid",uv))
    arm.animation_data_clear()
    for b in arm.pose.bones: b.matrix_basis=Matrix.Identity(4)
    return pieces
