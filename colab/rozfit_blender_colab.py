"""RozFit 3D Workout Studio — Google Colab + Blender Headless Render Script.

Run inside Google Colab (GPU runtime recommended):
  1. Upload `mixamo_pack.zip` containing:
       characters/male.fbx
       characters/female.fbx
       anims/{squat,push,climbers,plank,jacks,row,walk,stretch}.fbx
  2. Run: !python3 rozfit_blender_colab.py
  3. Download `rozfit_workouts.zip` and extract into `rozfit/assets/workouts/`.
"""

import os
import subprocess
import sys
import zipfile
from pathlib import Path

BLENDER_URL = "https://download.blender.org/release/Blender4.2/blender-4.2.3-linux-x64.tar.xz"
WORK_DIR = Path("/content/rozfit_render")
EXTRACT_DIR = WORK_DIR / "mixamo"
OUT_DIR = WORK_DIR / "workouts"
ZIP_IN = Path("/content/mixamo_pack.zip")
ZIP_OUT = Path("/content/rozfit_workouts.zip")

EXERCISES = ["squat", "push", "climbers", "plank", "jacks", "row", "walk", "stretch"]
GENDERS = ["male", "female"]


BLENDER_SCENE_SCRIPT = r'''
import math
import os
import sys
from pathlib import Path
import bpy

argv = sys.argv[sys.argv.index("--") + 1 :]
char_fbx, anim_fbx, out_mp4, gender, mode = argv

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE_NEXT"
scene.render.resolution_x = 720
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.fps = 30
scene.render.image_settings.file_format = "FFMPEG"
scene.render.ffmpeg.format = "MPEG4"
scene.render.ffmpeg.codec = "H264"
scene.render.ffmpeg.constant_rate_factor = "HIGH"
scene.render.ffmpeg.ffmpeg_preset = "GOOD"
scene.render.filepath = out_mp4

# Samsung Obsidian (#141714) world background
world = bpy.data.worlds.new("ObsidianWorld")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs[0].default_value = (0.014, 0.017, 0.014, 1.0)
bg.inputs[1].default_value = 1.0

# Studio floor disc
bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=2.2, depth=0.04, location=(0, 0, -0.02))
floor = bpy.context.active_object
floor_mat = bpy.data.materials.new("ObsidianFloor")
floor_mat.use_nodes = True
bsdf = floor_mat.node_tree.nodes.get("Principled BSDF")
bsdf.inputs["Base Color"].default_value = (0.018, 0.022, 0.018, 1.0)
bsdf.inputs["Roughness"].default_value = 0.28
floor.data.materials.append(floor_mat)

# Glowing Matcha (#5bb98c) / Champagne Oat (#d4bc84) studio ring
bpy.ops.mesh.primitive_torus_add(major_radius=1.05, minor_radius=0.012, major_segments=72, location=(0, 0, 0.005))
ring = bpy.context.active_object
ring_mat = bpy.data.materials.new("MatchaRing")
ring_mat.use_nodes = True
em = ring_mat.node_tree.nodes.new("ShaderNodeEmission")
em.inputs[0].default_value = (0.12, 0.55, 0.34, 1.0) if gender == "male" else (0.72, 0.56, 0.28, 1.0)
em.inputs[1].default_value = 4.0
ring_out = ring_mat.node_tree.nodes.get("Material Output")
ring_mat.node_tree.links.new(em.outputs[0], ring_out.inputs["Surface"])
ring.data.materials.append(ring_mat)

# 3-Point Samsung Studio Lighting
def add_area_light(name, loc, rot_deg, energy, color, size=2.5):
    ldata = bpy.data.lights.new(name=name, type="AREA")
    ldata.energy = energy
    ldata.color = color
    ldata.size = size
    lobj = bpy.data.objects.new(name=name, object_data=ldata)
    scene.collection.objects.link(lobj)
    lobj.location = loc
    lobj.rotation_euler = tuple(math.radians(a) for a in rot_deg)

add_area_light("KeyLight", (2.2, -2.5, 3.2), (55, 0, 38), 180, (1.0, 0.97, 0.92), 2.4)
add_area_light("MatchaFill", (-2.6, -1.6, 2.0), (65, 0, -58), 95, (0.36, 0.78, 0.56), 2.2)
add_area_light("ChampagneRim", (-0.6, 2.8, 2.4), (-60, 0, 170), 150, (0.90, 0.78, 0.52), 2.0)

# Import Character FBX
bpy.ops.import_scene.fbx(filepath=char_fbx, automatic_bone_orientation=True)
char_objs = [o for o in bpy.context.selected_objects]
armature = next((o for o in char_objs if o.type == "ARMATURE"), None)

# Import Animation FBX & transfer action
if os.path.exists(anim_fbx) and armature is not None:
    bpy.ops.import_scene.fbx(filepath=anim_fbx, automatic_bone_orientation=True)
    anim_objs = [o for o in bpy.context.selected_objects]
    anim_arm = next((o for o in anim_objs if o.type == "ARMATURE"), None)
    if anim_arm and anim_arm.animation_data and anim_arm.animation_data.action:
        action = anim_arm.animation_data.action.copy()
        armature.animation_data_create()
        armature.animation_data.action = action
        start_f = int(action.frame_range[0])
        end_f = max(start_f + 30, int(action.frame_range[1]))
        scene.frame_start = start_f
        scene.frame_end = end_f
    for o in anim_objs:
        bpy.data.objects.remove(o, do_unlink=True)
else:
    scene.frame_start = 1
    scene.frame_end = 60

# Frame 3/4 Studio Camera
cam_data = bpy.data.cameras.new("StudioCam")
cam_data.lens = 45
cam_obj = bpy.data.objects.new("StudioCam", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

is_floor = mode in ("push", "climbers", "plank")
cam_loc = (1.65, -2.35, 0.85 if is_floor else 1.25)
target_z = 0.35 if is_floor else 0.92
cam_obj.location = cam_loc

direction = (
    bpy.mathutils.Vector((0, 0, target_z)) - bpy.mathutils.Vector(cam_loc)
    if hasattr(bpy, "mathutils")
    else None
)
if direction is not None:
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
else:
    cam_obj.rotation_euler = (math.radians(78 if is_floor else 84), 0, math.radians(34))

bpy.ops.render.render(animation=True)
'''


def ensure_blender():
    blender_bin = Path("/content/blender/blender")
    if blender_bin.exists():
        return str(blender_bin)
    print("Installing Blender 4.2.3 & ffmpeg in Colab...")
    subprocess.run(["apt-get", "update", "-qq"], check=True)
    subprocess.run(["apt-get", "install", "-y", "-qq", "ffmpeg", "libxi6", "libxxf86vm1", "libxfixes3", "libgl1"], check=True)
    tar_path = WORK_DIR / "blender.tar.xz"
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    subprocess.run(["wget", "-q", "-O", str(tar_path), BLENDER_URL], check=True)
    subprocess.run(["mkdir", "-p", "/content/blender"], check=True)
    subprocess.run(["tar", "-xf", str(tar_path), "-C", "/content/blender", "--strip-components=1"], check=True)
    return str(blender_bin)


def main():
    if not ZIP_IN.exists():
        print(f"ERROR: Upload {ZIP_IN} first (see COLAB_RENDER_GUIDE.md).")
        sys.exit(1)

    blender_bin = ensure_blender()
    EXTRACT_DIR.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    with zipfile.ZipFile(ZIP_IN, "r") as zf:
        zf.extractall(EXTRACT_DIR)

    scene_script_path = WORK_DIR / "render_scene.py"
    scene_script_path.write_text(BLENDER_SCENE_SCRIPT, encoding="utf-8")

    for gender in GENDERS:
        char_fbx = EXTRACT_DIR / "characters" / f"{gender}.fbx"
        if not char_fbx.exists():
            print(f"Skipping {gender}: missing {char_fbx}")
            continue
        (OUT_DIR / gender).mkdir(parents=True, exist_ok=True)
        for mode in EXERCISES:
            anim_fbx = EXTRACT_DIR / "anims" / f"{mode}.fbx"
            raw_mp4 = OUT_DIR / gender / f"{mode}_raw.mp4"
            final_mp4 = OUT_DIR / gender / f"{mode}.mp4"
            print(f"Rendering {gender}/{mode}...")
            subprocess.run(
                [
                    blender_bin,
                    "-b",
                    "-P",
                    str(scene_script_path),
                    "--",
                    str(char_fbx),
                    str(anim_fbx),
                    str(raw_mp4),
                    gender,
                    mode,
                ],
                check=True,
            )
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    str(raw_mp4),
                    "-c:v",
                    "libx264",
                    "-pix_fmt",
                    "yuv420p",
                    "-crf",
                    "20",
                    "-movflags",
                    "+faststart",
                    str(final_mp4),
                ],
                check=True,
            )
            raw_mp4.unlink(missing_ok=True)

    with zipfile.ZipFile(ZIP_OUT, "w", zipfile.ZIP_DEFLATED) as zout:
        for file_path in OUT_DIR.rglob("*.mp4"):
            zout.write(file_path, file_path.relative_to(WORK_DIR))
    print(f"Done! Download {ZIP_OUT} and extract into rozfit/assets/workouts/")


if __name__ == "__main__":
    main()
