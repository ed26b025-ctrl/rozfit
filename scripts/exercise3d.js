// 3D-Shaded Articulated Exercise Character Engine (Samsung Health + Roberta's Gym style)
// Renders 60fps volumetric capsule limbs, studio mat/floor lighting, muscle-glow cues, and gender-specific models.

export function resolveExerciseMode(animType, name = "") {
  const n = String(name).toLowerCase();
  if (n.includes("jack") || n.includes("burpee") || n.includes("skip")) return "jacks";
  if (n.includes("climber") || n.includes("high knee") || n.includes("march")) return "climbers";
  if (n.includes("plank") || n.includes("dead bug") || n.includes("bird-dog")) return "plank";
  if (n.includes("lunge") || n.includes("deadlift") || n.includes("squat") || n.includes("bridge")) return "squat";
  if (n.includes("push") || n.includes("press") || n.includes("shoulder tap")) return "push";
  if (n.includes("row") || n.includes("pull") || n.includes("halo") || n.includes("cat-cow") || n.includes("squeeze")) return "row";
  if (n.includes("stretch") || n.includes("90/90") || n.includes("yoga") || n.includes("mobility")) return "stretch";
  if (animType === "squat" || animType === "push" || animType === "row" || animType === "stretch") return animType;
  return "walk";
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function drawCapsule3D(ctx, x1, y1, x2, y2, r1, r2, baseColor, hiColor, shColor, glowAlpha = 0, glowColor = "#1d7a4c") {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  ctx.save();
  if (glowAlpha > 0.01) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 14 * glowAlpha;
  }

  // Orthogonal gradient across limb thickness for 3D cylindrical volume
  const avgR = (r1 + r2) * 0.5;
  const grad = ctx.createLinearGradient(
    (x1 + x2) * 0.5 - nx * avgR,
    (y1 + y2) * 0.5 - ny * avgR,
    (x1 + x2) * 0.5 + nx * avgR,
    (y1 + y2) * 0.5 + ny * avgR
  );
  grad.addColorStop(0, hiColor);
  grad.addColorStop(0.45, baseColor);
  grad.addColorStop(1, shColor);

  ctx.beginPath();
  const angle = Math.atan2(dy, dx);
  ctx.arc(x1, y1, r1, angle + Math.PI / 2, angle - Math.PI / 2);
  ctx.arc(x2, y2, r2, angle - Math.PI / 2, angle + Math.PI / 2);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle specular rim
  ctx.beginPath();
  ctx.moveTo(x1 - nx * r1 * 0.45, y1 - ny * r1 * 0.45);
  ctx.lineTo(x2 - nx * r2 * 0.45, y2 - ny * r2 * 0.45);
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = Math.max(1.2, avgR * 0.22);
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.restore();
}

function drawSphere3D(ctx, x, y, r, hiColor, baseColor, shColor) {
  const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.1, x, y, r);
  grad.addColorStop(0, hiColor);
  grad.addColorStop(0.55, baseColor);
  grad.addColorStop(1, shColor);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
}

function drawDumbbell3D(ctx, x, y, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(-10, -2.5, 20, 5);
  const wGrad = ctx.createLinearGradient(0, -7, 0, 7);
  wGrad.addColorStop(0, "#64748b");
  wGrad.addColorStop(0.5, "#334155");
  wGrad.addColorStop(1, "#0f172a");
  ctx.fillStyle = wGrad;
  ctx.beginPath();
  ctx.roundRect(-13, -7, 6, 14, 2.5);
  ctx.roundRect(7, -7, 6, 14, 2.5);
  ctx.fill();
  ctx.restore();
}

export function startExercise3DStage(canvas, { animType, name, gender = "male", onTick } = {}) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext("2d");
  const mode = resolveExerciseMode(animType, name);
  const isFemale = gender === "female";

  let rafId = 0;
  let paused = false;
  let speed = 1;
  let simTime = 0;
  let lastTs = performance.now();
  let lastRep = -1;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(280, rect.width || 320);
    const h = Math.max(210, rect.height || 230);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const renderFrame = (now) => {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    if (!paused) simTime += dt * speed;

    const W = canvas.clientWidth || 320;
    const H = canvas.clientHeight || 230;
    const isDark = document.body.dataset.theme === "dark";

    ctx.clearRect(0, 0, W, H);

    // Palette tokens (Matcha & Oat / Dark Obsidian)
    const accent = isDark ? "#34d399" : "#1d7a4c";
    const accentHi = isDark ? "#6ee7b7" : "#2da166";
    const accentSh = isDark ? "#059669" : "#124e30";
    const topCloth = isFemale ? (isDark ? "#e08a5e" : "#c46d43") : accent;
    const topHi = isFemale ? "#f3b18f" : accentHi;
    const topSh = isFemale ? "#8c4321" : accentSh;
    const pantBase = isDark ? "#28332d" : "#2b302c";
    const pantHi = isDark ? "#43534a" : "#4a514c";
    const pantSh = isDark ? "#121714" : "#141614";
    const skinBase = "#e0ad8c";
    const skinHi = "#f6d3ba";
    const skinSh = "#b07c5c";
    const hairColor = "#1a1c1e";

    // Cycle timing per mode
    const cycleDur = mode === "jacks" ? 1.15 : mode === "climbers" ? 1.05 : mode === "walk" ? 1.25 : 2.3;
    const rawPhase = (simTime % cycleDur) / cycleDur;
    const repCount = Math.floor(simTime / cycleDur) + 1;
    const wave = 0.5 - 0.5 * Math.cos(rawPhase * Math.PI * 2); // smooth 0 -> 1 -> 0
    const sWave = Math.sin(rawPhase * Math.PI * 2); // -1 -> 1

    if (onTick && repCount !== lastRep) {
      lastRep = repCount;
      onTick({ repCount, phaseLabel: getPhaseLabel(mode, rawPhase) });
    } else if (onTick) {
      onTick({ repCount, phaseLabel: getPhaseLabel(mode, rawPhase) });
    }

    // 1. Samsung Health Studio Floor + Perspective Ring
    const cx = W * 0.5;
    const floorY = H * 0.83;

    const floorGrad = ctx.createRadialGradient(cx, floorY, 10, cx, floorY, W * 0.45);
    floorGrad.addColorStop(0, isDark ? "rgba(52, 211, 153, 0.16)" : "rgba(29, 122, 76, 0.13)");
    floorGrad.addColorStop(0.65, isDark ? "rgba(255,255,255,0.03)" : "rgba(24,23,21,0.04)");
    floorGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.ellipse(cx, floorY, W * 0.44, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tempo Progress Halo on Floor
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(24,23,21,0.08)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, floorY, 76, 16, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, floorY, 76, 16, 0, -Math.PI / 2, -Math.PI / 2 + rawPhase * Math.PI * 2);
    ctx.stroke();

    // Optional 3D Studio Mat for floor exercises
    const isFloor = mode === "push" || mode === "climbers" || mode === "plank";
    if (isFloor) {
      ctx.save();
      const matGrad = ctx.createLinearGradient(cx - 105, floorY - 6, cx + 105, floorY + 12);
      matGrad.addColorStop(0, isDark ? "#233029" : "#d8e7de");
      matGrad.addColorStop(1, isDark ? "#18211c" : "#bfd6c9");
      ctx.fillStyle = matGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 98, floorY - 8);
      ctx.lineTo(cx + 98, floorY - 8);
      ctx.lineTo(cx + 112, floorY + 12);
      ctx.lineTo(cx - 112, floorY + 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isDark ? "rgba(52,211,153,0.22)" : "rgba(29,122,76,0.2)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Ground Contact Shadow
    const shadowScale = mode === "jacks" ? 1 - wave * 0.28 : 1 - wave * 0.12;
    ctx.fillStyle = isDark ? "rgba(0,0,0,0.45)" : "rgba(24,23,21,0.14)";
    ctx.beginPath();
    ctx.ellipse(cx, floorY + 2, (isFloor ? 72 : 34) * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Compute 3D-Articulated Pose Coordinates
    const pose = computePose(mode, cx, floorY, wave, sWave, isFemale);

    // 3. Draw Character Back-to-Front (Depth sorted)
    const glowAmt = wave;
    const shR = isFemale ? 9.5 : 11.5;
    const hipR = isFemale ? 10 : 9.5;

    // Back Arm
    drawCapsule3D(ctx, pose.shB.x, pose.shB.y, pose.elB.x, pose.elB.y, 5.5, 4.8, skinBase, skinHi, skinSh);
    drawCapsule3D(ctx, pose.elB.x, pose.elB.y, pose.haB.x, pose.haB.y, 4.8, 4.0, skinBase, skinHi, skinSh);
    if (mode === "row") drawDumbbell3D(ctx, pose.haB.x, pose.haB.y, 0.2);

    // Back Leg
    drawCapsule3D(ctx, pose.hipB.x, pose.hipB.y, pose.knB.x, pose.knB.y, 8.2, 6.4, pantBase, pantHi, pantSh, mode === "squat" ? glowAmt * 0.65 : 0, accent);
    drawCapsule3D(ctx, pose.knB.x, pose.knB.y, pose.ftB.x, pose.ftB.y, 6.0, 4.6, isFemale ? pantBase : skinBase, isFemale ? pantHi : skinHi, isFemale ? pantSh : skinSh);
    drawSphere3D(ctx, pose.ftB.x + (isFloor ? -2 : 4), pose.ftB.y, 5.2, "#ffffff", "#e2e8f0", "#64748b");

    // Torso (3D Ribcage + Waist)
    drawCapsule3D(
      ctx,
      pose.hipC.x,
      pose.hipC.y,
      pose.shC.x,
      pose.shC.y,
      hipR,
      shR,
      topBaseColor(topCloth, pose),
      topHi,
      topSh,
      mode === "plank" || mode === "push" || mode === "row" ? glowAmt * 0.7 : 0,
      accent
    );

    // Front Leg
    drawCapsule3D(ctx, pose.hipF.x, pose.hipF.y, pose.knF.x, pose.knF.y, 8.6, 6.6, pantBase, pantHi, pantSh, mode === "squat" ? glowAmt * 0.85 : 0, accent);
    drawCapsule3D(ctx, pose.knF.x, pose.knF.y, pose.ftF.x, pose.ftF.y, 6.2, 4.8, isFemale ? pantBase : skinBase, isFemale ? pantHi : skinHi, isFemale ? pantSh : skinSh);
    drawSphere3D(ctx, pose.ftF.x + (isFloor ? -2 : 4), pose.ftF.y, 5.4, "#ffffff", "#f1f5f9", "#64748b");

    // Head + Neck + Gender Hair
    drawCapsule3D(ctx, pose.shC.x, pose.shC.y, pose.head.x, pose.head.y + 6, 4.5, 4.2, skinBase, skinHi, skinSh);
    drawSphere3D(ctx, pose.head.x, pose.head.y, 11.5, skinHi, skinBase, skinSh);

    // Hair & Ponytail physics
    ctx.save();
    ctx.fillStyle = hairColor;
    ctx.strokeStyle = hairColor;
    ctx.beginPath();
    ctx.arc(pose.head.x - (isFloor ? 2 : 0), pose.head.y - 2.5, 11.2, Math.PI * 0.95, Math.PI * 2.08);
    ctx.fill();
    if (isFemale) {
      const sway = sWave * 5;
      ctx.lineWidth = 5.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(pose.head.x - 9, pose.head.y - 4);
      ctx.quadraticCurveTo(pose.head.x - 19, pose.head.y + 4 + sway * 0.4, pose.head.x - 15 - sway * 0.4, pose.head.y + 18 + sway * 0.5);
      ctx.stroke();
    }
    ctx.restore();

    // Front Arm
    drawCapsule3D(ctx, pose.shF.x, pose.shF.y, pose.elF.x, pose.elF.y, 5.8, 5.0, skinBase, skinHi, skinSh, mode === "push" || mode === "row" ? glowAmt * 0.65 : 0, accent);
    drawCapsule3D(ctx, pose.elF.x, pose.elF.y, pose.haF.x, pose.haF.y, 5.0, 4.2, skinBase, skinHi, skinSh);
    if (mode === "row") drawDumbbell3D(ctx, pose.haF.x, pose.haF.y, -0.2);

    rafId = requestAnimationFrame(renderFrame);
  };

  rafId = requestAnimationFrame(renderFrame);

  return {
    stop() {
      cancelAnimationFrame(rafId);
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

function topBaseColor(c) {
  return c;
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

function computePose(mode, cx, floorY, wave, sWave, isFemale) {
  // 3/4 view squat
  if (mode === "squat") {
    const drop = wave * 34;
    const lean = wave * 12;
    const hipY = floorY - 62 + drop;
    const hipX = cx - wave * 10;
    const shX = cx + lean;
    const shY = hipY - 46 + wave * 6;
    const knX = cx + 18 + wave * 8;
    const knY = floorY - 32 + wave * 6;
    const armOutX = shX + 26 + wave * 16;
    const armOutY = shY + 12 - wave * 10;
    return {
      hipC: { x: hipX, y: hipY },
      shC: { x: shX, y: shY },
      head: { x: shX + 3, y: shY - 19 },
      shB: { x: shX + 5, y: shY + 3 },
      elB: { x: shX + 18, y: shY + 12 },
      haB: { x: armOutX + 4, y: armOutY },
      shF: { x: shX - 4, y: shY + 4 },
      elF: { x: shX + 12, y: shY + 14 },
      haF: { x: armOutX - 2, y: armOutY + 2 },
      hipB: { x: hipX + 6, y: hipY },
      knB: { x: knX + 8, y: knY - 2 },
      ftB: { x: cx + 14, y: floorY - 3 },
      hipF: { x: hipX - 4, y: hipY },
      knF: { x: knX - 4, y: knY },
      ftF: { x: cx - 12, y: floorY },
    };
  }

  // Floor Push-Up
  if (mode === "push") {
    const drop = wave * 24;
    const ftX = cx - 72;
    const ftY = floorY - 4;
    const shX = cx + 44;
    const shY = floorY - 42 + drop;
    const hipX = lerp(ftX, shX, 0.52);
    const hipY = lerp(ftY, shY, 0.52) - 3;
    const haX = shX + 8;
    const haY = floorY - 2;
    return {
      hipC: { x: hipX, y: hipY },
      shC: { x: shX, y: shY },
      head: { x: shX + 18, y: shY - 6 },
      shB: { x: shX + 2, y: shY - 2 },
      elB: { x: shX - 8 - wave * 10, y: lerp(shY, haY, 0.52) },
      haB: { x: haX + 6, y: haY - 3 },
      shF: { x: shX - 2, y: shY + 3 },
      elF: { x: shX - 12 - wave * 12, y: lerp(shY, haY, 0.52) + 2 },
      haF: { x: haX, y: haY },
      hipB: { x: hipX, y: hipY - 2 },
      knB: { x: lerp(ftX, hipX, 0.5), y: lerp(ftY, hipY, 0.5) - 2 },
      ftB: { x: ftX + 4, y: ftY - 3 },
      hipF: { x: hipX, y: hipY + 2 },
      knF: { x: lerp(ftX, hipX, 0.5), y: lerp(ftY, hipY, 0.5) + 1 },
      ftF: { x: ftX, y: ftY },
    };
  }

  // Mountain Climbers
  if (mode === "climbers") {
    const driveF = Math.max(0, sWave);
    const driveB = Math.max(0, -sWave);
    const ftX = cx - 70;
    const ftY = floorY - 4;
    const shX = cx + 46;
    const shY = floorY - 46;
    const hipX = lerp(ftX, shX, 0.52);
    const hipY = lerp(ftY, shY, 0.52) - 5;
    return {
      hipC: { x: hipX, y: hipY },
      shC: { x: shX, y: shY },
      head: { x: shX + 17, y: shY - 7 },
      shB: { x: shX + 2, y: shY - 2 },
      elB: { x: shX + 5, y: lerp(shY, floorY, 0.5) },
      haB: { x: shX + 8, y: floorY - 3 },
      shF: { x: shX - 2, y: shY + 3 },
      elF: { x: shX, y: lerp(shY, floorY, 0.5) },
      haF: { x: shX + 2, y: floorY - 1 },
      hipB: { x: hipX, y: hipY - 2 },
      knB: { x: lerp(cx - 32, cx + 16, driveB), y: lerp(floorY - 22, floorY - 28, driveB) },
      ftB: { x: lerp(ftX + 4, cx + 4, driveB), y: lerp(ftY - 3, floorY - 14, driveB) },
      hipF: { x: hipX, y: hipY + 2 },
      knF: { x: lerp(cx - 34, cx + 18, driveF), y: lerp(floorY - 20, floorY - 28, driveF) },
      ftF: { x: lerp(ftX, cx + 6, driveF), y: lerp(ftY, floorY - 12, driveF) },
    };
  }

  // Plank Hold (subtle isometric core brace & breathing)
  if (mode === "plank") {
    const breath = wave * 3;
    const ftX = cx - 74;
    const ftY = floorY - 4;
    const shX = cx + 46;
    const shY = floorY - 34 - breath;
    const hipX = lerp(ftX, shX, 0.52);
    const hipY = lerp(ftY, shY, 0.52) - 4 - breath * 0.7;
    return {
      hipC: { x: hipX, y: hipY },
      shC: { x: shX, y: shY },
      head: { x: shX + 17, y: shY - 6 },
      shB: { x: shX + 2, y: shY },
      elB: { x: shX + 2, y: floorY - 4 },
      haB: { x: shX + 22, y: floorY - 4 },
      shF: { x: shX - 2, y: shY + 3 },
      elF: { x: shX - 2, y: floorY - 2 },
      haF: { x: shX + 20, y: floorY - 2 },
      hipB: { x: hipX, y: hipY - 2 },
      knB: { x: lerp(ftX, hipX, 0.5), y: lerp(ftY, hipY, 0.5) - 2 },
      ftB: { x: ftX + 4, y: ftY - 3 },
      hipF: { x: hipX, y: hipY + 2 },
      knF: { x: lerp(ftX, hipX, 0.5), y: lerp(ftY, hipY, 0.5) + 1 },
      ftF: { x: ftX, y: ftY },
    };
  }

  // Jumping Jacks (Front-facing 3D jump)
  if (mode === "jacks") {
    const hop = Math.sin(wave * Math.PI) * 14;
    const spread = wave * 24;
    const hipY = floorY - 64 - hop;
    const shY = hipY - 48;
    const armAngle = lerp(1.3, -1.25, wave);
    const armLen = 36;
    return {
      hipC: { x: cx, y: hipY },
      shC: { x: cx, y: shY },
      head: { x: cx, y: shY - 19 },
      shB: { x: cx + (isFemale ? 11 : 13), y: shY + 2 },
      elB: { x: cx + 13 + Math.cos(armAngle) * 18, y: shY + 2 + Math.sin(armAngle) * 18 },
      haB: { x: cx + 13 + Math.cos(armAngle) * armLen, y: shY + 2 + Math.sin(armAngle) * armLen },
      shF: { x: cx - (isFemale ? 11 : 13), y: shY + 2 },
      elF: { x: cx - 13 - Math.cos(armAngle) * 18, y: shY + 2 + Math.sin(armAngle) * 18 },
      haF: { x: cx - 13 - Math.cos(armAngle) * armLen, y: shY + 2 + Math.sin(armAngle) * armLen },
      hipB: { x: cx + 7, y: hipY },
      knB: { x: cx + 9 + spread * 0.55, y: hipY + 32 },
      ftB: { x: cx + 8 + spread, y: floorY - hop },
      hipF: { x: cx - 7, y: hipY },
      knF: { x: cx - 9 - spread * 0.55, y: hipY + 32 },
      ftF: { x: cx - 8 - spread, y: floorY - hop },
    };
  }

  // Bent-Over Dumbbell Row
  if (mode === "row") {
    const hipX = cx - 14;
    const hipY = floorY - 66;
    const shX = cx + 18;
    const shY = hipY - 32;
    const pull = wave * 24;
    return {
      hipC: { x: hipX, y: hipY },
      shC: { x: shX, y: shY },
      head: { x: shX + 12, y: shY - 15 },
      shB: { x: shX + 4, y: shY + 2 },
      elB: { x: shX - 6 - pull * 0.7, y: shY + 18 - pull * 0.65 },
      haB: { x: shX + 6 - pull * 0.45, y: shY + 38 - pull },
      shF: { x: shX - 4, y: shY + 5 },
      elF: { x: shX - 10 - pull * 0.85, y: shY + 20 - pull * 0.7 },
      haF: { x: shX + 2 - pull * 0.5, y: shY + 40 - pull },
      hipB: { x: hipX + 6, y: hipY },
      knB: { x: hipX + 14, y: floorY - 33 },
      ftB: { x: cx + 6, y: floorY - 3 },
      hipF: { x: hipX - 5, y: hipY },
      knF: { x: hipX + 4, y: floorY - 33 },
      ftF: { x: cx - 10, y: floorY },
    };
  }

  // Stretch / Mobility (Deep Lunge / Overhead Reach)
  if (mode === "stretch") {
    const hipY = floorY - 58 + wave * 12;
    const shY = hipY - 48;
    const reach = wave * 28;
    return {
      hipC: { x: cx, y: hipY },
      shC: { x: cx + 4, y: shY },
      head: { x: cx + 5, y: shY - 19 },
      shB: { x: cx + 8, y: shY + 2 },
      elB: { x: cx + 12, y: shY - 14 - reach * 0.5 },
      haB: { x: cx + 8, y: shY - 28 - reach * 0.8 },
      shF: { x: cx - 6, y: shY + 3 },
      elF: { x: cx - 10, y: shY - 12 - reach * 0.5 },
      haF: { x: cx - 6, y: shY - 26 - reach * 0.8 },
      hipB: { x: cx - 6, y: hipY },
      knB: { x: cx - 20, y: floorY - 28 },
      ftB: { x: cx - 32, y: floorY - 2 },
      hipF: { x: cx + 6, y: hipY },
      knF: { x: cx + 22, y: floorY - 30 },
      ftF: { x: cx + 24, y: floorY },
    };
  }

  // Brisk Walk / Cardio Stride (default)
  const stride = sWave * 22;
  const bounce = Math.abs(sWave) * 4;
  const hipY = floorY - 68 - bounce;
  const shY = hipY - 48;
  return {
    hipC: { x: cx, y: hipY },
    shC: { x: cx + 3, y: shY },
    head: { x: cx + 5, y: shY - 19 },
    shB: { x: cx + 6, y: shY + 3 },
    elB: { x: cx + 6 + stride * 0.65, y: shY + 20 },
    haB: { x: cx + 10 + stride * 0.95, y: shY + 34 - Math.abs(stride) * 0.25 },
    shF: { x: cx - 4, y: shY + 4 },
    elF: { x: cx - 4 - stride * 0.65, y: shY + 20 },
    haF: { x: cx - stride * 0.95, y: shY + 34 - Math.abs(stride) * 0.25 },
    hipB: { x: cx + 4, y: hipY },
    knB: { x: cx + 4 - stride * 0.6, y: floorY - 34 },
    ftB: { x: cx + 4 - stride, y: floorY - Math.max(0, -sWave) * 7 },
    hipF: { x: cx - 4, y: hipY },
    knF: { x: cx - 4 + stride * 0.6, y: floorY - 34 },
    ftF: { x: cx - 4 + stride, y: floorY - Math.max(0, sWave) * 7 },
  };
}
