# Bake a Mixamo knife clip (Stabbing.fbx) into first-person arm tracks for the class overlay's knife.
# Run: python3 -I tools/viewmodel/bake_knife_stab.py <Stabbing.fbx> <out.json>
#
# View space (x right, y up, -z forward, metres) from an eye just in front of the head. The eye follows the
# head's position but not its turn, so a lunge reads as the arm driving forward rather than the camera moving.
# Per sample and arm (left, right): [wrist xyz, elbow xyz, shoulder xyz, palm quat xyzw, curls thumb..pinky]
# in the format roster-arms' poseClip/fitClip reads (palm basis: middle finger, index->pinky across, normal).
import bpy, sys, json, math
from mathutils import Matrix, Vector

src, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=src)
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; sc = bpy.context.scene
W = arm.matrix_world
P = 'mixamorig:'
def head(n): return W @ arm.pose.bones[P + n].head
def tail(n): return W @ arm.pose.bones[P + n].tail
# Mixamo world: character faces -Y, right is -X, up is Z  ->  ours: x = -X, y = Z, z = Y
V = Matrix(((-1, 0, 0), (0, 0, 1), (0, 1, 0)))
def v_arr(v): return [round(v.x, 5), round(v.y, 5), round(v.z, 5)]
def q_arr(q): return [round(q.x, 5), round(q.y, 5), round(q.z, 5), round(q.w, 5)]
f0, f1 = int(arm.animation_data.action.frame_range[0]), int(arm.animation_data.action.frame_range[1])
frames = list(range(f0, f1 + 1))
EYE_OFF = Vector((0, -.09, .07))          # in front of and above the head bone
H = []
for f in frames:
    sc.frame_set(f)
    eye = head('Head') + EYE_OFF
    to = lambda p: V @ (p - eye)
    row = []
    for s in ('Left', 'Right'):
        w = head(s + 'Hand')
        mid = to(head(s + 'HandMiddle1')) - to(w)
        across = to(head(s + 'HandIndex1')) - to(head(s + 'HandPinky1'))
        mid.normalize(); cross = mid.cross(across).normalized(); across = cross.cross(mid).normalized()
        palm = Matrix((mid, across, cross)).transposed().to_quaternion()
        curls = []
        for d in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'):
            a = (head(s + 'Hand' + d + '2') - head(s + 'Hand' + d + '1')).normalized()
            b = (head(s + 'Hand' + d + '4') - head(s + 'Hand' + d + '3')).normalized()
            curls.append(round(math.acos(max(-1, min(1, a.dot(b)))), 4))
        row.append(v_arr(to(w)) + v_arr(to(head(s + 'ForeArm'))) + v_arr(to(head(s + 'Arm'))) + q_arr(palm) + curls)
    H.append(row)
json.dump({'source': 'Stabbing.fbx (Mixamo)', 'fps': 30, 'frames': frames, 'hands': H}, open(out, 'w'), separators=(',', ':'))
for i in (0, 9, 17, 23, 35, 51, len(H) - 1):
    print('f%d R wrist' % frames[i], H[i][1][:3], 'curls', H[i][1][13:], 'L wrist', H[i][0][:3])
