# RozFit 3D Workout Video Render Guide (Google Colab + Mixamo)

## 1. Download Free 3D Characters & Animations from Mixamo (2 mins)
Go to [mixamo.com](https://www.mixamo.com) (free Adobe sign-in):

### Characters (Download with `FBX Binary`, `T-Pose`)
1. **Male Trainer** (e.g., *Ch38* or *Adam* / *Remy* in athletic wear) → save as `characters/male.fbx`
2. **Female Trainer** (e.g., *Ch03* or *Shannon* / *Kaya* in athletic wear) → save as `characters/female.fbx`

### Animations (Download with `FBX Binary`, `Without Skin`, `30 fps`, check `In Place`)
Save inside `anims/`:
1. `squat.fbx` — Search **"Air Squat"**
2. `push.fbx` — Search **"Push Up"**
3. `climbers.fbx` — Search **"Mountain Climber"** (or **"Running"**)
4. `plank.fbx` — Search **"Plank"**
5. `jacks.fbx` — Search **"Jumping Jacks"**
6. `row.fbx` — Search **"Kettlebell Swing"** or **"Bicep Curl"** / **"Row"**
7. `walk.fbx` — Search **"Walking"**
8. `stretch.fbx` — Search **"Lunges"** or **"Warming Up"**

Zip the two folders (`characters/` and `anims/`) into `mixamo_pack.zip`.

---

## 2. Render in Google Colab (Free GPU)
1. Open [colab.research.google.com](https://colab.research.google.com) → **Runtime → Change runtime type → T4 GPU**.
2. Upload `mixamo_pack.zip` and `rozfit_blender_colab.py` to `/content/`.
3. Run:
   ```bash
   !python3 /content/rozfit_blender_colab.py
   ```
4. Download `/content/rozfit_workouts.zip` when finished.

---

## 3. Add to RozFit
Extract `workouts/male/*.mp4` and `workouts/female/*.mp4` into:
`rozfit/assets/workouts/male/` and `rozfit/assets/workouts/female/`

Refresh RozFit (`http://127.0.0.1:8787/?v=45`) — the 3D Form Guide automatically switches from the live 3D fallback canvas to your studio-rendered MP4 loops!
