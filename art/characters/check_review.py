"""Kiểm tra bản duyệt mà không ghi tệp. Chạy từ thư mục art/characters.

blender -b Trio.blend --python-exit-code 1 -P check_review.py

Kết quả giúp tìm khung cần xem lại. Vẫn cần đối chiếu ảnh gốc để duyệt
màu da, nét diễn, hình dáng và điểm tiếp xúc với đạo cụ.
"""

import bpy
from mathutils import Vector


def fits(camera, item, aspect):
    # Máy ảnh trực giao. Ảnh chân dung, dáng diễn và toàn thân khác tỷ lệ.
    transform = camera.matrix_world.inverted() @ item.matrix_world
    half = camera.data.ortho_scale / 2

    def inside(point):
        x, y, z = transform @ point
        return (abs(x) <= half and abs(y) <= half / aspect
                and camera.data.clip_start <= -z <= camera.data.clip_end)

    return (all(inside(Vector(p)) for p in item.bound_box)
            or all(inside(v.co) for v in item.data.vertices))


def face_signature(mesh):
    # Đọc tọa độ thực để phát hiện khuôn mặt bị nhân bản dù tên khác nhau.
    return tuple(tuple(round(axis, 5) for axis in v.co) for v in mesh.vertices)


def review(scene):
    rigs = [o for o in scene.objects if o.type == 'ARMATURE']
    errors = []
    marks = sorted(m.frame for m in scene.timeline_markers)
    if len(rigs) != 3 or not scene.camera or scene.camera.data.type != 'ORTHO':
        raise ValueError('Cần mở cảnh ba nhân vật và máy ảnh trực giao trong Trio.blend')
    if marks != list(range(1, 212, 10)):
        errors.append(f'Kiểm tra mốc trên dòng thời gian {marks}')
    for img in bpy.data.images:
        if img.filepath and img.users and not img.packed_file:
            errors.append(f'Ảnh ngoài cần đóng gói {img.filepath}')
    seen = {rig: {} for rig in rigs}
    for frame in marks:
        scene.frame_set(frame)
        deps = bpy.context.evaluated_depsgraph_get()
        portrait = frame >= 121
        aspect = 1680 / 610 if portrait else 2136 / 1080 if frame == 1 else 1452 / 600
        names = []
        for rig in rigs:
            prefix = f'{frame:03}  {rig.name}'
            parts = [o for o in rig.children if o.type == 'MESH' and not o.hide_render]
            faces = [o for o in parts if 'Nét ·' in o.name]
            if len(faces) != 1:
                errors.append(f'{prefix} có {len(faces)} nét mặt hiện cùng lúc')
            else:
                face = faces[0]
                names.append(face.name)
                if frame in (121, 181, 191, 201, 211):
                    signature = face_signature(face.evaluated_get(deps).data)
                    previous = seen[rig].setdefault(signature, frame)
                    if previous != frame:
                        errors.append(f'{prefix} trùng hình học mặt ở khung {previous}')
            for side in ('.L', '.R'):
                if sum(o.name.endswith(side) for o in parts) != 1:
                    errors.append(f'{prefix} kiểm tra tay {side}')
            for part in parts:
                if part.hide_viewport or part.hide_get():
                    errors.append(f'{prefix} ẩn khi xem trong Blender {part.name}')
                if portrait and not any(label in part.name for label in
                                        ('Nét ·', 'Nón', 'Tóc', 'Gương mặt')):
                    continue
                if not fits(scene.camera, part.evaluated_get(deps), aspect):
                    errors.append(f'{prefix} ngoài khung {part.name}')
        print(frame, ' | '.join(names))
    if errors:
        raise ValueError('\n'.join(errors))
    print(f'Đã kiểm tra {len(marks)} khung, {len(rigs)} nhân vật và 5 nét mặt mỗi người.')


if __name__ == '__main__':
    active = bpy.context.scene
    original_frame = active.frame_current
    try:
        review(active)
    finally:
        active.frame_set(original_frame)
