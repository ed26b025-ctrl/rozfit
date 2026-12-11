// Real-Time Three.js Mixamo FBX 3D Trainer Studio (Samsung Obsidian + Roberta's Gym style)
import * as THREE from "three";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const MODEL_CACHE = {};

function findBone(boneMap, suffix) {
  if (boneMap[suffix]) return boneMap[suffix];
  const key = Object.keys(boneMap).find((k) => k.endsWith(suffix));
  return key ? boneMap[key] : null;
}

function loadMixamoModel(gender, onProgress) {
  if (MODEL_CACHE[gender]) {
    return Promise.resolve(MODEL_CACHE[gender]);
  }
  const url = `./assets/models/${gender === "female" ? "female" : "male"}.fbx`;
  const loader = new FBXLoader();
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (group) => {
        // Normalize height to ~1.72m and place feet at y = 0
        group.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(group);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scale = size.y > 0.01 ? 1.72 / size.y : 0.01;
        group.scale.setScalar(scale);

        group.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(group);
        const center = new THREE.Vector3();
        scaledBox.getCenter(center);
        group.position.x -= center.x;
        group.position.z -= center.z;
        group.position.y -= scaledBox.min.y;

        group.updateMatrixWorld(true);
        const boneMap = {};
        const restState = {};
        group.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            if (child.material) {
              const mats = Array.isArray(child.material) ? child.material : [child.material];
              mats.forEach((m) => {
                m.side = THREE.DoubleSide;
              });
            }
          }
          if (child.isBone) {
            boneMap[child.name] = child;
            const parentWorldQuat = new THREE.Quaternion();
            if (child.parent) child.parent.getWorldQuaternion(parentWorldQuat);
            restState[child.name] = {
              rot: child.rotation.clone(),
              quat: child.quaternion.clone(),
              pos: child.position.clone(),
              parentWorldQuat,
              invParentWorldQuat: parentWorldQuat.clone().invert(),
            };
          }
        });

        const entry = {
          group,
          boneMap,
          restState,
          baseRootPos: group.position.clone(),
          baseRootRot: group.rotation.clone(),
        };
        MODEL_CACHE[gender] = entry;
        resolve(entry);
      },
      (xhr) => {
        if (onProgress && xhr.lengthComputable) {
          onProgress(Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)));
        }
      },
      (err) => reject(err)
    );
  });
}

const _tmpEuler = new THREE.Euler();
const _tmpQuat = new THREE.Quaternion();
const _tmpLocalQuat = new THREE.Quaternion();

function resetPose(entry) {
  entry.group.position.copy(entry.baseRootPos);
  entry.group.rotation.copy(entry.baseRootRot);
  Object.keys(entry.boneMap).forEach((name) => {
    const b = entry.boneMap[name];
    const r = entry.restState[name];
    if (b && r) {
      b.quaternion.copy(r.quat);
      b.position.copy(r.pos);
    }
  });
}

// Rotate a bone in Character Space (+X=Left, +Y=Up, +Z=Forward) with zero gimbal lock
function rotateBoneChar(entry, suffix, pitchX = 0, yawY = 0, rollZ = 0) {
  const b = findBone(entry.boneMap, suffix);
  if (!b) return;
  const r = entry.restState[b.name];
  if (!r) return;
  _tmpEuler.set(pitchX, yawY, rollZ, "YXZ");
  _tmpQuat.setFromEuler(_tmpEuler);
  _tmpLocalQuat.copy(r.invParentWorldQuat).multiply(_tmpQuat).multiply(r.parentWorldQuat);
  b.quaternion.premultiply(_tmpLocalQuat);
}

function shiftHips(entry, dx = 0, dy = 0, dz = 0) {
  const b = findBone(entry.boneMap, "Hips");
  if (!b) return;
  const r = entry.restState[b.name];
  if (!r) return;
  const invScale = entry.group.scale.y > 0 ? 1 / entry.group.scale.y : 100;
  b.position.set(r.pos.x + dx * invScale, r.pos.y + dy * invScale, r.pos.z + dz * invScale);
}

// Natural human rep curve: controlled lower (45%), brief hold (10%), crisp drive (35%), breath (10%)
function athleticRepWave(rawPhase) {
  if (rawPhase < 0.45) {
    const t = rawPhase / 0.45;
    return 0.5 - 0.5 * Math.cos(Math.PI * t);
  }
  if (rawPhase < 0.55) {
    return 1.0;
  }
  if (rawPhase < 0.90) {
    const t = (rawPhase - 0.55) / 0.35;
    return 0.5 + 0.5 * Math.cos(Math.PI * t);
  }
  return 0.0;
}

const _tmpVec = new THREE.Vector3();

// Snap lowest foot/hand contact bone right onto the dark exercise mat (y = 0.018) so character never floats or sinks
function groundCharacterToMat(entry, mode, airborneLift = 0) {
  entry.group.updateMatrixWorld(true);
  const contactNames =
    mode === "push" || mode === "plank" || mode === "climbers"
      ? ["LeftToeBase", "RightToeBase", "LeftFoot", "RightFoot", "LeftHand", "RightHand"]
      : ["LeftToeBase", "RightToeBase", "LeftFoot", "RightFoot"];
  let minY = Infinity;
  contactNames.forEach((n) => {
    const b = findBone(entry.boneMap, n);
    if (b) {
      b.getWorldPosition(_tmpVec);
      if (_tmpVec.y < minY) minY = _tmpVec.y;
    }
  });
  if (Number.isFinite(minY)) {
    const targetY = 0.022 + airborneLift;
    entry.group.position.y += targetY - minY;
  }
}

function applyExercisePose(entry, mode, wave, sWave) {
  resetPose(entry);

  if (mode === "squat") {
    const d = wave;
    // Hip hinge back + knee bend forward keeps center of mass over midfoot
    rotateBoneChar(entry, "Hips", 0.08 * d, 0, 0);
    rotateBoneChar(entry, "Spine", 0.24 * d, 0, 0);
    rotateBoneChar(entry, "Spine1", 0.14 * d, 0, 0);
    rotateBoneChar(entry, "Spine2", 0.08 * d, 0, 0);
    rotateBoneChar(entry, "Neck", -0.18 * d, 0, 0);
    rotateBoneChar(entry, "Head", -0.22 * d, 0, 0);
    rotateBoneChar(entry, "LeftUpLeg", -1.28 * d, 0.14 * d, 0.12 * d);
    rotateBoneChar(entry, "RightUpLeg", -1.28 * d, -0.14 * d, -0.12 * d);
    rotateBoneChar(entry, "LeftLeg", 1.88 * d, 0, 0);
    rotateBoneChar(entry, "RightLeg", 1.88 * d, 0, 0);
    rotateBoneChar(entry, "LeftFoot", -0.58 * d, 0, 0);
    rotateBoneChar(entry, "RightFoot", -0.58 * d, 0, 0);
    rotateBoneChar(entry, "LeftArm", -1.25 * d, 0, -1.32 + 0.95 * d);
    rotateBoneChar(entry, "RightArm", -1.25 * d, 0, 1.32 - 0.95 * d);
    rotateBoneChar(entry, "LeftForeArm", -0.35 * d, 0.35 * d, 0);
    rotateBoneChar(entry, "RightForeArm", -0.35 * d, -0.35 * d, 0);
    groundCharacterToMat(entry, mode);
    return;
  }

  if (mode === "push") {
    // Full-body push-up: straight plank body pivots from toes; hands under shoulders, elbows tuck ~45 deg
    const d = wave;
    entry.group.rotation.x = Math.PI * 0.42 + d * 0.075;
    entry.group.position.z = -0.78;
    rotateBoneChar(entry, "Spine", -0.02, 0, 0);
    rotateBoneChar(entry, "Neck", -0.2, 0, 0);
    rotateBoneChar(entry, "Head", -0.28, 0, 0);
    rotateBoneChar(entry, "LeftShoulder", 0, 0.2 * d, 0);
    rotateBoneChar(entry, "RightShoulder", 0, -0.2 * d, 0);
    rotateBoneChar(entry, "LeftArm", -1.38 + 0.62 * d, 0, -1.08 + 0.42 * d);
    rotateBoneChar(entry, "RightArm", -1.38 + 0.62 * d, 0, 1.08 - 0.42 * d);
    rotateBoneChar(entry, "LeftForeArm", -0.1 - 1.25 * d, 0.28 * d, 0);
    rotateBoneChar(entry, "RightForeArm", -0.1 - 1.25 * d, -0.28 * d, 0);
    rotateBoneChar(entry, "LeftHand", -0.95, 0, 0);
    rotateBoneChar(entry, "RightHand", -0.95, 0, 0);
    rotateBoneChar(entry, "LeftFoot", 0.9, 0, 0);
    rotateBoneChar(entry, "RightFoot", 0.9, 0, 0);
    groundCharacterToMat(entry, mode);
    return;
  }

  if (mode === "climbers") {
    entry.group.rotation.x = Math.PI * 0.40;
    entry.group.position.z = -0.76;
    const lDrive = Math.max(0, sWave);
    const rDrive = Math.max(0, -sWave);
    rotateBoneChar(entry, "Neck", -0.2, 0, 0);
    rotateBoneChar(entry, "Head", -0.28, 0, 0);
    rotateBoneChar(entry, "Spine", 0.05, 0.1 * sWave, 0);
    rotateBoneChar(entry, "LeftArm", -1.38, 0, -1.22);
    rotateBoneChar(entry, "RightArm", -1.38, 0, 1.22);
    rotateBoneChar(entry, "LeftHand", -0.95, 0, 0);
    rotateBoneChar(entry, "RightHand", -0.95, 0, 0);
    rotateBoneChar(entry, "LeftUpLeg", -1.38 * lDrive, 0, 0.06);
    rotateBoneChar(entry, "LeftLeg", 1.62 * lDrive, 0, 0);
    rotateBoneChar(entry, "RightUpLeg", -1.38 * rDrive, 0, -0.06);
    rotateBoneChar(entry, "RightLeg", 1.62 * rDrive, 0, 0);
    rotateBoneChar(entry, "LeftFoot", 0.85, 0, 0);
    rotateBoneChar(entry, "RightFoot", 0.85, 0, 0);
    groundCharacterToMat(entry, mode);
    return;
  }

  if (mode === "plank") {
    entry.group.rotation.x = Math.PI * 0.46;
    entry.group.position.z = -0.78;
    rotateBoneChar(entry, "Spine", -0.03 + wave * 0.025, 0, 0);
    rotateBoneChar(entry, "Neck", -0.2, 0, 0);
    rotateBoneChar(entry, "Head", -0.26, 0, 0);
    rotateBoneChar(entry, "LeftArm", -1.28, 0, -1.26);
    rotateBoneChar(entry, "RightArm", -1.28, 0, 1.26);
    rotateBoneChar(entry, "LeftForeArm", -1.35, 0.35, 0);
    rotateBoneChar(entry, "RightForeArm", -1.35, -0.35, 0);
    rotateBoneChar(entry, "LeftFoot", 0.92, 0, 0);
    rotateBoneChar(entry, "RightFoot", 0.92, 0, 0);
    groundCharacterToMat(entry, mode);
    return;
  }

  if (mode === "jacks") {
    const hop = Math.sin(wave * Math.PI) * 0.14;
    const kneeSoft = Math.sin(wave * Math.PI) * 0.22;
    rotateBoneChar(entry, "Spine", 0.04 * wave, 0, 0);
    rotateBoneChar(entry, "LeftShoulder", 0, 0, 0.16 * wave);
    rotateBoneChar(entry, "RightShoulder", 0, 0, -0.16 * wave);
    rotateBoneChar(entry, "LeftArm", -0.1 * wave, 0, -1.34 + 2.58 * wave);
    rotateBoneChar(entry, "RightArm", -0.1 * wave, 0, 1.34 - 2.58 * wave);
    rotateBoneChar(entry, "LeftForeArm", -0.22, 0, 0);
    rotateBoneChar(entry, "RightForeArm", -0.22, 0, 0);
    rotateBoneChar(entry, "LeftUpLeg", -0.14 * kneeSoft, 0, 0.42 * wave);
    rotateBoneChar(entry, "RightUpLeg", -0.14 * kneeSoft, 0, -0.42 * wave);
    rotateBoneChar(entry, "LeftLeg", 0.28 * kneeSoft, 0, 0);
    rotateBoneChar(entry, "RightLeg", 0.28 * kneeSoft, 0, 0);
    groundCharacterToMat(entry, mode, hop);
    return;
  }

  if (mode === "row") {
    // Athletic hip hinge: hips back, flat back ~38 deg, arms hang straight down then pull elbows past ribs
    const p = wave;
    rotateBoneChar(entry, "Hips", 0.12, 0, 0);
    rotateBoneChar(entry, "Spine", 0.24, 0, 0);
    rotateBoneChar(entry, "Spine1", 0.18, 0, 0);
    rotateBoneChar(entry, "Spine2", 0.12, 0, 0);
    rotateBoneChar(entry, "Neck", -0.22, 0, 0);
    rotateBoneChar(entry, "Head", -0.28, 0, 0);
    rotateBoneChar(entry, "LeftUpLeg", -0.34, 0, 0.06);
    rotateBoneChar(entry, "RightUpLeg", -0.34, 0, -0.06);
    rotateBoneChar(entry, "LeftLeg", 0.48, 0, 0);
    rotateBoneChar(entry, "RightLeg", 0.48, 0, 0);
    rotateBoneChar(entry, "LeftFoot", -0.14, 0, 0);
    rotateBoneChar(entry, "RightFoot", -0.14, 0, 0);
    rotateBoneChar(entry, "LeftShoulder", 0, -0.24 * p, 0);
    rotateBoneChar(entry, "RightShoulder", 0, 0.24 * p, 0);
    rotateBoneChar(entry, "LeftArm", -0.62 + 0.92 * p, 0, -1.32);
    rotateBoneChar(entry, "RightArm", -0.62 + 0.92 * p, 0, 1.32);
    rotateBoneChar(entry, "LeftForeArm", -0.22 - 1.28 * p, 0.15, 0);
    rotateBoneChar(entry, "RightForeArm", -0.22 - 1.28 * p, -0.15, 0);
    groundCharacterToMat(entry, mode);
    return;
  }

  if (mode === "stretch") {
    const d = wave;
    rotateBoneChar(entry, "Spine", -0.08 * d, 0, 0);
    rotateBoneChar(entry, "Spine1", -0.08 * d, 0, 0);
    rotateBoneChar(entry, "Head", -0.12 * d, 0, 0);
    rotateBoneChar(entry, "LeftUpLeg", -0.92 * d, 0, 0.06);
    rotateBoneChar(entry, "LeftLeg", 1.15 * d, 0, 0);
    rotateBoneChar(entry, "LeftFoot", -0.22 * d, 0, 0);
    rotateBoneChar(entry, "RightUpLeg", 0.58 * d, 0, -0.06);
    rotateBoneChar(entry, "RightLeg", 0.35 * d, 0, 0);
    rotateBoneChar(entry, "LeftArm", -0.25 * d, 0, -1.32 + 2.45 * d);
    rotateBoneChar(entry, "RightArm", -0.25 * d, 0, 1.32 - 2.45 * d);
    rotateBoneChar(entry, "LeftForeArm", -0.2 * d, 0, 0);
    rotateBoneChar(entry, "RightForeArm", -0.2 * d, 0, 0);
    groundCharacterToMat(entry, mode);
    return;
  }

  // Brisk Walk / Cardio Stride — grounded contralateral gait
  const s = sWave;
  rotateBoneChar(entry, "Hips", 0.04, 0.09 * s, 0.03 * s);
  rotateBoneChar(entry, "Spine", 0.05, -0.11 * s, 0);
  rotateBoneChar(entry, "Spine1", 0, -0.08 * s, 0);
  rotateBoneChar(entry, "LeftUpLeg", -0.48 * s, 0, 0.03);
  rotateBoneChar(entry, "RightUpLeg", 0.48 * s, 0, -0.03);
  rotateBoneChar(entry, "LeftLeg", Math.max(0.06, 0.72 * s), 0, 0);
  rotateBoneChar(entry, "RightLeg", Math.max(0.06, -0.72 * s), 0, 0);
  rotateBoneChar(entry, "LeftFoot", -0.16 * s, 0, 0);
  rotateBoneChar(entry, "RightFoot", 0.16 * s, 0, 0);
  rotateBoneChar(entry, "LeftArm", 0.52 * s, 0, -1.34);
  rotateBoneChar(entry, "RightArm", -0.52 * s, 0, 1.34);
  rotateBoneChar(entry, "LeftForeArm", -0.55 - Math.max(0, -s) * 0.35, 0.18, 0);
  rotateBoneChar(entry, "RightForeArm", -0.55 - Math.max(0, s) * 0.35, -0.18, 0);
  groundCharacterToMat(entry, mode);
}

function getPhaseLabel(mode, rawPhase) {
  const down = rawPhase < 0.5;
  if (mode === "squat") return down ? "LOWER HIPS · 2s" : "DRIVE UP!";
  if (mode === "push") return down ? "CHEST TO MAT" : "PRESS STRONG";
  if (mode === "row") return down ? "SQUEEZE BACK" : "CONTROLLED LOWER";
  if (mode === "jacks") return down ? "EXPLODE OUT" : "SOFT LANDING";
  if (mode === "climbers") return "DRIVE KNEES";
  if (mode === "plank") return "BRACE CORE";
  if (mode === "stretch") return down ? "DEEP BREATH" : "OPEN UP";
  return "BRISK RHYTHM";
}

export function startMixamo3DStage(container, { mode = "squat", gender = "male", onProgress, onReady, onError, onTick } = {}) {
  if (!container) return { stop() {}, togglePause() { return false; }, setSpeed() {} };

  const W = container.clientWidth || 320;
  const H = container.clientHeight || 264;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#ebe8e0");
  scene.fog = new THREE.Fog("#ebe8e0", 6.5, 13);

  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 30);
  camera.position.set(1.25, 1.42, 2.75);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.85, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 1.7;
  controls.maxDistance = 4.6;
  controls.maxPolarAngle = Math.PI * 0.49;

  // Bright Sunlit Modern Gym Studio Floor, Dark Grey Mat & Wood Slat Wall
  const floorGeo = new THREE.PlaneGeometry(12, 12);
  const floorMat = new THREE.MeshStandardMaterial({ color: "#d5d1c7", roughness: 0.78, metalness: 0.04 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const matGeo = new THREE.BoxGeometry(2.1, 0.018, 1.35);
  const matMaterial = new THREE.MeshStandardMaterial({ color: "#2b2e2d", roughness: 0.88, metalness: 0.05 });
  const exerciseMat = new THREE.Mesh(matGeo, matMaterial);
  exerciseMat.position.set(0, 0.009, 0);
  exerciseMat.receiveShadow = true;
  scene.add(exerciseMat);

  const wallGeo = new THREE.PlaneGeometry(6.5, 3.6);
  const wallMat = new THREE.MeshStandardMaterial({ color: "#c9b395", roughness: 0.85, metalness: 0.02 });
  const backWall = new THREE.Mesh(wallGeo, wallMat);
  backWall.position.set(0, 1.8, -2.35);
  backWall.receiveShadow = true;
  scene.add(backWall);

  // Natural Daylight Studio Lighting
  const hemi = new THREE.HemisphereLight("#ffffff", "#cfc9bd", 1.35);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight("#fffcf5", 2.2);
  keyLight.position.set(2.8, 4.4, 2.6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 12;
  scene.add(keyLight);

  const windowFill = new THREE.DirectionalLight("#eef6ff", 1.1);
  windowFill.position.set(-2.6, 2.4, 2.0);
  scene.add(windowFill);

  const rimLight = new THREE.DirectionalLight("#fff6e6", 0.9);
  rimLight.position.set(0, 2.6, -2.4);
  scene.add(rimLight);

  let rafId = 0;
  let disposed = false;
  let paused = false;
  let speed = 1;
  let simTime = 0;
  let lastTs = performance.now();
  let modelEntry = null;

  loadMixamoModel(gender, onProgress)
    .then((entry) => {
      if (disposed) return;
      modelEntry = entry;
      scene.add(entry.group);
      const isFloor = mode === "push" || mode === "climbers" || mode === "plank";
      if (isFloor) {
        controls.target.set(0, 0.35, -0.2);
        camera.position.set(1.85, 1.05, 2.25);
      }
      controls.update();
      if (onReady) onReady();
    })
    .catch((err) => {
      if (!disposed && onError) onError(err);
    });

  const cycleDur = mode === "jacks" ? 1.15 : mode === "climbers" ? 1.05 : mode === "walk" ? 1.25 : 2.3;

  const animate = (now) => {
    if (disposed) return;
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    if (!paused && modelEntry) {
      simTime += dt * speed;
      const rawPhase = (simTime % cycleDur) / cycleDur;
      const repCount = Math.floor(simTime / cycleDur) + 1;
      const wave = athleticRepWave(rawPhase);
      const sWave = Math.sin(rawPhase * Math.PI * 2);
      applyExercisePose(modelEntry, mode, wave, sWave);
      if (onTick) onTick({ repCount, phaseLabel: getPhaseLabel(mode, rawPhase) });
    }
    controls.update();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(animate);
  };
  rafId = requestAnimationFrame(animate);

  return {
    stop() {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (modelEntry && modelEntry.group.parent === scene) {
        scene.remove(modelEntry.group);
      }
      controls.dispose();
      renderer.dispose();
    },
    togglePause() {
      paused = !paused;
      return paused;
    },
    setSpeed(newSpeed) {
      speed = newSpeed;
    },
  };
}
