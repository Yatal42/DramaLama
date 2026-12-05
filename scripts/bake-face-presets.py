import json
import math
import struct
from pathlib import Path

ROOT = Path('/Users/tal/Projects/dramalama')
OBJ = Path('/tmp/mh-face/base.obj')
TARGET_DIR = Path('/tmp/mh-face/t')
OUT = ROOT / 'assets/avatar/faces/presets.glb'

SHAPES = {
    'shapeOval': [('head_head-oval.target', 1)],
    'shapeRound': [
        ('head_head-round.target', 0.8),
        ('head_head-fat-incr.target', 0.35),
        ('head_head-scale-horiz-incr.target', 0.4),
        ('head_head-scale-vert-decr.target', 0.5),
        ('cheek_l-cheek-volume-incr.target', 0.35),
        ('cheek_r-cheek-volume-incr.target', 0.35),
    ],
    'shapeSquare': [
        ('head_head-square.target', 1),
        ('head_head-rectangular.target', 1),
        ('chin_chin-width-incr.target', 2.2),
        ('chin_chin-bones-incr.target', 1.5),
        ('head_head-scale-horiz-incr.target', 0.95),
        ('cheek_l-cheek-bones-decr.target', 1),
        ('cheek_r-cheek-bones-decr.target', 1),
    ],
    'shapeHeart': [
        ('head_head-invertedtriangular.target', 1),
        ('chin_chin-width-decr.target', 3),
        ('chin_chin-triangle.target', 1.5),
        ('head_head-scale-horiz-incr.target', 0.75),
        ('head_head-scale-vert-incr.target', 0.3),
    ],
    'shapeLong': [
        ('head_head-scale-vert-incr.target', 1.15),
        ('head_head-scale-horiz-decr.target', 1.2),
        ('chin_chin-height-incr.target', 1),
    ],
    'shapeWide': [
        ('head_head-scale-horiz-incr.target', 2.4),
        ('head_head-scale-vert-decr.target', 1.1),
        ('head_head-fat-incr.target', 0.25),
    ],
}

DETAILS = {
    'noseButton': [('nose_nose-point-up.target', 1), ('nose_nose-volume-decr.target', 1), ('nose_nose-scale-vert-decr.target', 0.65)],
    'noseNarrow': [('nose_nose-scale-horiz-decr.target', 1)],
    'noseWide': [('nose_nose-scale-horiz-incr.target', 1)],
    'noseBold': [('nose_nose-scale-depth-incr.target', 1)],
    'noseUpturned': [('nose_nose-point-up.target', 1)],
    'browSoft': [('eyebrows_eyebrows-trans-up.target', 0.7)],
    'browArched': [('eyebrows_eyebrows-angle-up.target', 1)],
    'browThick': [('eyebrows_eyebrows-trans-down.target', 1)],
    'browAngled': [('eyebrows_eyebrows-angle-down.target', 1)],
    'browThin': [('eyebrows_eyebrows-trans-up.target', 1)],
    'eyeRound': [('eyes_l-eye-height1-incr.target', 1), ('eyes_r-eye-height1-incr.target', 1)],
    'eyeAlmond': [('eyes_l-eye-height1-decr.target', 1), ('eyes_r-eye-height1-decr.target', 1), ('eyes_l-eye-scale-incr.target', 0.45), ('eyes_r-eye-scale-incr.target', 0.45)],
    'eyeWide': [('eyes_l-eye-scale-incr.target', 1), ('eyes_r-eye-scale-incr.target', 1), ('eyes_l-eye-height1-incr.target', 0.45), ('eyes_r-eye-height1-incr.target', 0.45)],
    'eyeNarrow': [('eyes_l-eye-scale-decr.target', 1), ('eyes_r-eye-scale-decr.target', 1), ('eyes_l-eye-height1-decr.target', 0.55), ('eyes_r-eye-height1-decr.target', 0.55)],
    'eyeDoe': [('eyes_l-eye-height2-incr.target', 1), ('eyes_r-eye-height2-incr.target', 1), ('eyes_l-eye-height1-incr.target', 0.55), ('eyes_r-eye-height1-incr.target', 0.55)],
    'eyeHooded': [('eyes_l-eye-eyefold-down.target', 1), ('eyes_r-eye-eyefold-down.target', 1), ('eyes_l-eye-height1-decr.target', 0.45), ('eyes_r-eye-height1-decr.target', 0.45)],
}

MORPH_ORDER = list(SHAPES) + list(DETAILS)


def load_obj(path):
    verts = []
    groups = {}
    current = None
    faces = []
    for line in path.read_text().splitlines():
        if line.startswith('v '):
            verts.append(tuple(map(float, line.split()[1:4])))
        elif line.startswith('g ') or line.startswith('o '):
            if current is not None:
                groups[current] = faces
            current = line.split()[1]
            faces = []
        elif line.startswith('f '):
            idx = tuple(int(part.split('/')[0]) - 1 for part in line.split()[1:])
            faces.append(idx)
    if current is not None:
        groups[current] = faces
    return verts, groups


def load_target(name):
    moves = {}
    for line in (TARGET_DIR / name).read_text().splitlines():
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        parts = line.split()
        if len(parts) != 4:
            continue
        moves[int(parts[0])] = (float(parts[1]), float(parts[2]), float(parts[3]))
    return moves


def combine(recipe):
    out = {}
    for name, weight in recipe:
        for index, delta in load_target(name).items():
            prev = out.get(index, (0.0, 0.0, 0.0))
            out[index] = (prev[0] + delta[0] * weight, prev[1] + delta[1] * weight, prev[2] + delta[2] * weight)
    return out


def triangulate(faces):
    tris = []
    for face in faces:
        if len(face) == 3:
            tris.append(face)
        elif len(face) == 4:
            tris.append((face[0], face[1], face[2]))
            tris.append((face[0], face[2], face[3]))
    return tris


def head_vertex(point):
    x, y, z = point
    if y >= 6.48:
        return True
    return y >= 6.22 and math.hypot(x, z - 0.15) < 0.62


def boundary_edges(tris):
    counts = {}
    directed = {}
    for tri in tris:
        for a, b in ((tri[0], tri[1]), (tri[1], tri[2]), (tri[2], tri[0])):
            key = (a, b) if a < b else (b, a)
            counts[key] = counts.get(key, 0) + 1
            directed[key] = (a, b)
    return [directed[key] for key, count in counts.items() if count == 1]


def add_normal(normals, tri, positions):
    a, b, c = (positions[tri[0]], positions[tri[1]], positions[tri[2]])
    nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1])
    ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])
    nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    length = math.sqrt(nx * nx + ny * ny + nz * nz) or 1
    nx, ny, nz = nx / length, ny / length, nz / length
    for index in tri:
        normals[index][0] += nx
        normals[index][1] += ny
        normals[index][2] += nz


def packed_normals(count, tris, positions):
    raw = [[0.0, 0.0, 0.0] for _ in range(count)]
    for tri in tris:
        add_normal(raw, tri, positions)
    out = []
    for nx, ny, nz in raw:
        length = math.sqrt(nx * nx + ny * ny + nz * nz) or 1
        out.append((nx / length, ny / length, nz / length))
    return out


def dist2(a, b):
    return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2


def follow_point(base, shaped, point, anchors):
    nearest = sorted(anchors, key=lambda item: dist2(point, base[item]))[:8]
    if not nearest:
        return (0.0, 0.0, 0.0)
    dx = dy = dz = 0.0
    for item in nearest:
        dx += shaped[item][0] - base[item][0]
        dy += shaped[item][1] - base[item][1]
        dz += shaped[item][2] - base[item][2]
    scale = 1 / len(nearest)
    return (dx * scale, dy * scale, dz * scale)


def follow_delta(base, shaped, index, anchors):
    return follow_point(base, shaped, base[index], anchors)


def to_meters(point, origin):
    return ((point[0] - origin[0]) / 10, (point[1] - origin[1]) / 10, (point[2] - origin[2]) / 10)


def submesh(source_tris, positions, morphs):
    used = sorted({index for tri in source_tris for index in tri})
    remap = {old: new for new, old in enumerate(used)}
    tris = [(remap[a], remap[b], remap[c]) for a, b, c in source_tris]
    base = [positions[index] for index in used]
    deltas = []
    for morph in morphs:
        deltas.append([(morph[index][0] - positions[index][0], morph[index][1] - positions[index][1], morph[index][2] - positions[index][2]) for index in used])
    return base, tris, deltas


def shifted_copy(base, tris, deltas, shift):
    moved = [(point[0] + shift[0], point[1] + shift[1], point[2] + shift[2]) for point in base]
    return moved, tris, deltas


def metrics(points):
    xs = [point[0] for point in points]
    ys = [point[1] for point in points]

    def band(y0, y1, zmin):
        picked = [point for point in points if y0 <= point[1] <= y1 and point[2] >= zmin]
        if len(picked) < 4:
            return 0
        return (max(point[0] for point in picked) - min(point[0] for point in picked)) * 10

    return {
        'w': (max(xs) - min(xs)) * 10,
        'h': (max(ys) - min(ys)) * 10,
        'jaw': band(6.45, 6.8, 0.55),
        'cheek': band(6.95, 7.25, 0.45),
        'brow': band(7.45, 7.75, 0.35),
    }


def write_glb(meshes, crown_y, neck_bottom):
    blob = bytearray()
    views = []
    accessors = []

    def align(n=4):
        while len(blob) % n:
            blob.append(0)

    def push_floats(values):
        align()
        start = len(blob)
        for value in values:
            blob.extend(struct.pack('<f', float(value)))
        views.append({'buffer': 0, 'byteOffset': start, 'byteLength': len(blob) - start, 'target': 34962})
        return len(views) - 1

    def push_indices(indices):
        align()
        start = len(blob)
        for value in indices:
            blob.extend(struct.pack('<H', int(value)))
        views.append({'buffer': 0, 'byteOffset': start, 'byteLength': len(blob) - start, 'target': 34963})
        return len(views) - 1

    def vec_accessor(view, count):
        accessors.append({'bufferView': view, 'componentType': 5126, 'count': count, 'type': 'VEC3'})
        return len(accessors) - 1

    gltf_meshes = []
    nodes = []
    child_nodes = []
    for name, base, tris, deltas in meshes:
        indices = [index for tri in tris for index in tri]
        index_view = push_indices(indices)
        accessors.append({'bufferView': index_view, 'componentType': 5123, 'count': len(indices), 'type': 'SCALAR'})
        index_acc = len(accessors) - 1
        position_acc = vec_accessor(push_floats([coord for point in base for coord in point]), len(base))
        normals = packed_normals(len(base), tris, base)
        normal_acc = vec_accessor(push_floats([coord for point in normals for coord in point]), len(base))
        targets = []
        morphed_normals = []
        for delta in deltas:
            shaped = [(base[i][0] + delta[i][0], base[i][1] + delta[i][1], base[i][2] + delta[i][2]) for i in range(len(base))]
            morphed_normals.append(packed_normals(len(base), tris, shaped))
        for delta, shaped_normals in zip(deltas, morphed_normals):
            normal_delta = []
            for i in range(len(base)):
                normal_delta.extend((
                    shaped_normals[i][0] - normals[i][0],
                    shaped_normals[i][1] - normals[i][1],
                    shaped_normals[i][2] - normals[i][2],
                ))
            targets.append({
                'POSITION': vec_accessor(push_floats([coord for point in delta for coord in point]), len(base)),
                'NORMAL': vec_accessor(push_floats(normal_delta), len(base)),
            })
        gltf_meshes.append({
            'name': name,
            'primitives': [{
                'attributes': {'POSITION': position_acc, 'NORMAL': normal_acc},
                'indices': index_acc,
                'mode': 4,
                'targets': targets,
            }],
            'extras': {'targetNames': MORPH_ORDER},
            'weights': [0] * len(MORPH_ORDER),
        })
        nodes.append({'name': name, 'mesh': len(gltf_meshes) - 1})
        child_nodes.append(len(nodes) - 1)
    nodes.insert(0, {'name': 'FacePreset', 'children': [index + 1 for index in child_nodes], 'extras': {'crownY': crown_y, 'neckBottom': neck_bottom}})
    gltf = {
        'asset': {
            'version': '2.0',
            'generator': 'dramalama-face-presets',
            'copyright': 'CC0 MakeHuman base mesh and targets. Data Collection AB, Joel Palmius, Jonas Hauquier, Manuel Bastioni.',
        },
        'scene': 0,
        'scenes': [{'nodes': [0]}],
        'nodes': nodes,
        'meshes': gltf_meshes,
        'accessors': accessors,
        'bufferViews': views,
        'buffers': [{'byteLength': len(blob)}],
    }
    json_chunk = json.dumps(gltf, separators=(',', ':')).encode('utf-8')
    while len(json_chunk) % 4:
        json_chunk += b' '
    while len(blob) % 4:
        blob.append(0)
    total = 12 + 8 + len(json_chunk) + 8 + len(blob)
    out = bytearray()
    out.extend(struct.pack('<III', 0x46546C67, 2, total))
    out.extend(struct.pack('<II', len(json_chunk), 0x4E4F534A))
    out.extend(json_chunk)
    out.extend(struct.pack('<II', len(blob), 0x004E4942))
    out.extend(blob)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_bytes(out)


def main():
    verts, groups = load_obj(OBJ)
    body_tris = [tri for tri in triangulate(groups['body']) if all(head_vertex(verts[index]) for index in tri)]
    head_ids = sorted({index for tri in body_tris for index in tri})
    head_set = set(head_ids)
    eye_groups = ['helper-l-eye', 'helper-r-eye']
    lash_groups = ['helper-l-eyelashes-1', 'helper-l-eyelashes-2', 'helper-r-eyelashes-1', 'helper-r-eyelashes-2']
    tooth_groups = ['helper-upper-teeth', 'helper-lower-teeth']
    helper_ids = set()
    for name in eye_groups + lash_groups + tooth_groups:
        for tri in triangulate(groups[name]):
            helper_ids.update(tri)
    eye_centers = []
    for name in eye_groups:
        ids = sorted({index for tri in triangulate(groups[name]) for index in tri})
        count = len(ids)
        eye_centers.append((
            sum(verts[index][0] for index in ids) / count,
            sum(verts[index][1] for index in ids) / count,
            sum(verts[index][2] for index in ids) / count,
            name,
            set(ids),
        ))
    origin = (
        (eye_centers[0][0] + eye_centers[1][0]) / 2,
        (eye_centers[0][1] + eye_centers[1][1]) / 2,
        (eye_centers[0][2] + eye_centers[1][2]) / 2,
    )
    lip_ids = set()
    for name in ('mouth_mouth-upperlip-height-incr.target', 'mouth_mouth-lowerlip-height-incr.target'):
        for index, delta in load_target(name).items():
            if index not in head_set:
                continue
            if math.sqrt(delta[0] ** 2 + delta[1] ** 2 + delta[2] ** 2) < 0.008:
                continue
            point = verts[index]
            if point[2] > origin[2] + 0.05 and 6.48 < point[1] < 6.88:
                lip_ids.add(index)
    brow_ids = set()
    for name in ('eyebrows_eyebrows-angle-up.target', 'eyebrows_eyebrows-trans-up.target'):
        for index, delta in load_target(name).items():
            if index not in head_set:
                continue
            if math.sqrt(delta[0] ** 2 + delta[1] ** 2 + delta[2] ** 2) < 0.003:
                continue
            point = verts[index]
            if point[2] > origin[2] - 0.15 and point[1] > origin[1] + 0.08:
                brow_ids.add(index)
    lip_tris = [tri for tri in body_tris if sum(index in lip_ids for index in tri) == 3]
    skin_tris = list(body_tris)
    brow_tris = [tri for tri in body_tris if sum(index in brow_ids for index in tri) >= 2]
    print('skin', len(skin_tris), 'lips', len(lip_tris), 'brows', len(brow_tris))

    base = [to_meters(point, origin) for point in verts]
    shaped_sets = []
    recipes = {**SHAPES, **DETAILS}
    anchors = head_ids
    for morph_name in MORPH_ORDER:
        moves = combine(recipes[morph_name])
        shaped = list(base)
        for index, delta in moves.items():
            if index >= len(shaped):
                continue
            point = shaped[index]
            shaped[index] = (point[0] + delta[0] / 10, point[1] + delta[1] / 10, point[2] + delta[2] / 10)
        for index in helper_ids:
            before = base[index]
            after = shaped[index]
            if dist2(before, after) > 1e-10:
                continue
            dx, dy, dz = follow_delta(base, shaped, index, anchors)
            shaped[index] = (before[0] + dx, before[1] + dy, before[2] + dz)
        shaped_sets.append(shaped)
        if morph_name.startswith('shape'):
            moves = combine(recipes[morph_name])
            posed = []
            for index in head_ids:
                point = verts[index]
                delta = moves.get(index)
                if delta:
                    point = (point[0] + delta[0], point[1] + delta[1], point[2] + delta[2])
                posed.append(point)
            stat = metrics(posed)
            print(morph_name, ' '.join(f'{key}={value:.1f}cm' for key, value in stat.items()))

    crown = max(base[index][1] for index in head_ids)
    print('crownY', round(crown, 4))

    low = [index for index in head_ids if abs(base[index][0]) < 0.06]
    low.sort(key=lambda index: base[index][1])
    neck_anchors = low[:48]
    neck_x = sum(base[index][0] for index in neck_anchors) / len(neck_anchors)
    neck_z = sum(base[index][2] for index in neck_anchors) / len(neck_anchors)
    neck_rings = ((-0.086, 0.042, -0.04), (-0.112, 0.044, -0.043), (-0.136, 0.045, -0.046), (-0.158, 0.046, -0.048))
    neck_sides = 16
    neck_ids = []
    full_base = list(base)
    full_shapes = [list(shaped) for shaped in shaped_sets]
    for y, radius, ring_z in neck_rings:
        for side in range(neck_sides):
            angle = math.tau * side / neck_sides
            point = (neck_x + math.cos(angle) * radius, y, ring_z + math.sin(angle) * radius)
            neck_ids.append(len(full_base))
            full_base.append(point)
            for shaped in full_shapes:
                dx, dy, dz = follow_point(base, shaped, point, neck_anchors)
                shaped.append((point[0] + dx * 0.12, point[1] + dy, point[2] + dz * 0.12))
    neck_tris = []
    for ring in range(len(neck_rings) - 1):
        for side in range(neck_sides):
            nxt = (side + 1) % neck_sides
            a = neck_ids[ring * neck_sides + side]
            b = neck_ids[ring * neck_sides + nxt]
            c = neck_ids[(ring + 1) * neck_sides + nxt]
            d = neck_ids[(ring + 1) * neck_sides + side]
            neck_tris.append((a, b, c))
            neck_tris.append((a, c, d))
    skin_plus = skin_tris + neck_tris
    print('neck tube', len(neck_anchors), 'center', round(neck_x, 3), round(neck_z, 3), 'lowY', round(min(base[index][1] for index in neck_anchors), 3))

    head_base, head_tris, head_deltas = submesh(skin_plus, full_base, full_shapes)
    baked = [('FaceHead', head_base, head_tris, head_deltas)]
    brow_base, brow_tris_r, brow_deltas = submesh(brow_tris, base, shaped_sets)
    baked.append(('FaceBrows', [(point[0], point[1] + 0.0012, point[2] + 0.0014) for point in brow_base], brow_tris_r, brow_deltas))
    lip_base, lip_tris_r, lip_deltas = submesh(lip_tris, base, shaped_sets)
    baked.append(('FaceLips', [(point[0], point[1], point[2] + 0.0006) for point in lip_base], lip_tris_r, lip_deltas))

    def helper_piece(names, part_name, classify=None):
        tris = []
        for name in names:
            tris.extend(triangulate(groups[name]))
        if classify:
            kept = []
            for tri in tris:
                ids = list(tri)
                center = eye_centers[0] if any(index in eye_centers[0][4] for index in ids) else eye_centers[1]
                mx = sum(verts[index][0] for index in ids) / 3
                my = sum(verts[index][1] for index in ids) / 3
                mz = sum(verts[index][2] for index in ids) / 3
                direction = (mx - center[0], my - center[1], mz - center[2])
                length = math.sqrt(direction[0] ** 2 + direction[1] ** 2 + direction[2] ** 2) or 1
                forward = direction[2] / length
                angle = math.degrees(math.acos(max(-1, min(1, forward))))
                if classify(angle):
                    kept.append(tri)
            tris = kept
        base_p, tris_p, deltas = submesh(tris, base, shaped_sets)
        return part_name, base_p, tris_p, deltas

    for piece in (
        helper_piece(eye_groups, 'FaceSclera', lambda angle: angle >= 36),
        helper_piece(eye_groups, 'FaceIris', lambda angle: 15 <= angle < 36),
        helper_piece(eye_groups, 'FacePupil', lambda angle: angle < 15),
        helper_piece(lash_groups, 'FaceLashes'),
        helper_piece(tooth_groups, 'FaceTeeth'),
    ):
        baked.append(piece)

    for name, base_p, tris_p, _deltas in baked:
        if not tris_p:
            print('missing', name)
        else:
            print(name, 'verts', len(base_p), 'tris', len(tris_p))
    write_glb(baked, crown, neck_rings[-1][0])
    print('wrote', OUT, OUT.stat().st_size)


if __name__ == '__main__':
    main()
