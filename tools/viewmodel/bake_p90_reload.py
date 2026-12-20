# Bake the P90 reload clip (P90Reload.fbx) into gun-relative tracks for the class overlay.
# Run: python3 tools/viewmodel/bake_p90_reload.py <P90Reload.fbx> <out.json>
#
# Everything is expressed in our P90's model frame (x right, y up, -z forward):
#   g: gun sway in view space  [qx,qy,qz,qw, dx,dy,dz]  (d in gun-model units)
#   m: magazine offset/turn in gun space about its centre [dx,dy,dz, qx,qy,qz,qw]
#   v: gun pose in view space from the character's eyes [qx,qy,qz,qw, px,py,pz] (gun-model units)
#   h: left arm in gun space  [wrist xyz, elbow xyz, shoulder xyz, palm quat xyzw, curls thumb..pinky]
import bpy, sys, json, math
from mathutils import Matrix, Vector, Quaternion

src, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=src)
arm = bpy.data.objects['Armature']; sc = bpy.context.scene
W = arm.matrix_world

def rigid(m):
    loc, rot, _ = m.decompose()
    return Matrix.Translation(loc) @ rot.to_matrix().to_4x4()
def bone(n): return rigid(W @ arm.pose.bones[n].matrix)
def head(n): return W @ arm.pose.bones[n].head
def tail(n): return W @ arm.pose.bones[n].tail

# World -> our view axes: our x = -X (character's right), y = Z (up), z = Y (character faces -Y).
V = Matrix(((-1, 0, 0), (0, 0, 1), (0, 1, 0)))
S = 1.45                                  # our P90 is ~1.45x their model (gun length and magazine)
OUR_MAG = Vector((0, .048, -.026))        # TopCassetteRig rest in our model

sc.frame_set(1)
G1 = bone('PistolGrip'); R1 = G1.to_3x3()
A = V @ R1                                # their gun-local -> our gun-local rotation
mag_mesh = bpy.data.objects['Cube']
ev = mag_mesh.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh()
vs = [mag_mesh.matrix_world @ v.co for v in em.vertices]   # posed (skinned) magazine at frame 1
ev.to_mesh_clear()
mag_c_world = sum(vs, Vector()) / len(vs)
lc = G1.inverted() @ mag_c_world          # magazine centre in their gun-local
L1 = G1.inverted() @ bone('Mag')
c1 = mag_c_world.copy()

def ours(Gt, p):                          # world point -> our gun-local point
    return OUR_MAG + S * (A @ ((Gt.inverted() @ p) - lc))
def q_arr(q): return [round(q.x, 5), round(q.y, 5), round(q.z, 5), round(q.w, 5)]
def v_arr(v): return [round(v.x, 5), round(v.y, 5), round(v.z, 5)]

# Eyes: above the head bone and slightly forward; our gun origin in their gun-local.
EYE = head('Head') + Vector((0, -.04, .09))
P0 = lc + A.transposed() @ ((Vector((0, 0, 0)) - OUR_MAG) / S)

frames = list(range(1, 215, 2)) + [214]
G, M, H, VW = [], [], [], []
for f in frames:
    sc.frame_set(f)
    Gt = bone('PistolGrip'); Rt = Gt.to_3x3()
    # Gun sway, about the magazine centre, in our view space.
    rd = (V @ (Rt @ R1.transposed()) @ V.transposed()).to_quaternion()
    ct = Gt @ lc
    G.append(q_arr(rd) + v_arr(S * (V @ (ct - c1))))
    qv = (V @ Rt @ A.transposed()).to_quaternion()
    VW.append(q_arr(qv) + v_arr(S * (V @ ((Gt @ P0) - EYE))))
    # Magazine relative to the gun.
    Lt = Gt.inverted() @ bone('Mag')
    D = Lt @ L1.inverted()
    rm = (A @ D.to_3x3() @ A.transposed()).to_quaternion()
    M.append(v_arr(S * (A @ ((D @ lc) - lc))) + q_arr(rm))
    # Left arm and palm basis (middle finger, index->pinky across), as in roster-arms' inversePalm.
    w = head('Hand.L')
    mid = ours(Gt, head('F21.L')) - ours(Gt, w)
    across = ours(Gt, head('F11.L')) - ours(Gt, head('F41.L'))
    mid.normalize(); cross = mid.cross(across).normalized(); across = cross.cross(mid).normalized()
    palm = Matrix((mid, across, cross)).transposed().to_quaternion()
    curls = []
    for i in (5, 1, 2, 3, 4):           # thumb, index, middle, ring, pinky
        a = (head(f'F{i}2.L') - head(f'F{i}1.L')).normalized()
        b = (tail(f'F{i}3.L') - head(f'F{i}3.L')).normalized()
        curls.append(round(math.acos(max(-1, min(1, a.dot(b)))), 4))
    H.append(v_arr(ours(Gt, w)) + v_arr(ours(Gt, head('Lowerarm.L'))) + v_arr(ours(Gt, head('Upperarm.L')))
             + q_arr(palm) + curls)

json.dump({'source': 'P90Reload.fbx', 'fps': 60, 'frames': frames, 'g': G, 'm': M, 'h': H, 'v': VW},
          open(out, 'w'), separators=(',', ':'))
print('samples', len(frames), 'view f1', VW[0], 'view f71', VW[35], 'wrist f1', H[0][:3], 'elbow f1', H[0][3:6], 'mag max off',
      max(abs(x) for r in M for x in r[:3]))
