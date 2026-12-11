import { LANG_ORDER, LANG_LABELS, t } from "./i18n.js";
import { startExercise3DStage, resolveExerciseMode } from "./exercise3d.js?v=46";
import {
  WORKOUT_CATALOG,
  MEAL_SCAN_PRESETS,
  DIETITIAN_PLANS
} from "./data.js";
import {
  supabase,
  sendEmailOtp,
  verifyEmailOtp,
  signOutUser,
  fetchAllRecipesFromDb,
  fetchMyProfileFromDb,
  upsertMyProfileToDb,
  fetchAllProfilesFromDb,
  fetchTodayMealsFromDb,
  insertMealLogToDb,
  fetchTodayMetricsFromDb,
  upsertTodayMetricsToDb,
  fetchMedicinesFromDb,
  insertMedicineToDb,
  toggleMedicineInDb,
  fetchPostsFromDb,
  insertPostToDb,
  fetchMyFollowsFromDb,
  toggleFollowInDb
} from "./supabaseClient.js?v=1";

const STORAGE_KEY = "rozfit_prod_prefs_v1";
try { localStorage.removeItem("rozfit_app_state_v1"); } catch {}

let dbRecipes = [];
let COMMUNITY_PEOPLE = [];
let authState = {
  ready: false,
  session: null,
  user: null,
  needsProfileSetup: false,
  emailStep: "enter_email",
  pendingEmail: "",
  authError: "",
  authBusy: false
};

function makeEmptyProfile(userId, email = "") {
  const defaultName = email ? email.split("@")[0] : "RozFit Member";
  return ensureProfileDefaults({
    id: userId || "pending",
    name: defaultName,
    avatar: defaultName.slice(0, 1).toUpperCase(),
    age: 26,
    gender: "female",
    weightKg: 65,
    targetWeightKg: 60,
    heightCm: 165,
    diet: "veg",
    equipment: "mat",
    goalMode: "loss",
    dailyBudgetKcal: 1650,
    proteinTargetG: 65,
    fiberTargetG: 28,
    stepsToday: 0,
    stepsTarget: 7000,
    weeklySteps: [0, 0, 0, 0, 0, 0, 0],
    waterGlasses: 0,
    mood: "calm",
    calmMode: false,
    mealsToday: [],
    medicines: [],
    cycleDay: 14,
    cycleLength: 28,
    cycleSignals: [],
    streakDays: 1,
    activeDots: 1,
    hairTip: "Balanced protein + iron keeps hair strong."
  });
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function ensureProfileDefaults(prof) {
  if (!Array.isArray(prof.medicines)) {
    prof.medicines = [];
  }
  if (!prof.dietitianKey) {
    if (prof.age >= 50) prof.dietitianKey = "senior50";
    else if ((prof.bodyType || "").toLowerCase().includes("lean")) prof.dietitianKey = "lean";
    else prof.dietitianKey = "athletic";
  }
  if (!prof.goalMode) {
    prof.goalMode = prof.age >= 50 ? "maintain" : "loss";
  }
  if (!prof.targetWeightKg) {
    prof.targetWeightKg = prof.goalMode === "loss" ? Math.max(45, (prof.weightKg || 65) - 4) : (prof.weightKg || 65);
  }
  if (!prof.movePlan) {
    const defaultDays = prof.age >= 50 ? 4 : 5;
    prof.movePlan = {
      surveyDone: false,
      goal: prof.goalMode === "loss" ? "lose_weight" : "stay_active",
      focusAreas: ["Full Body", "Belly & Core"],
      fitnessLevel: prof.age >= 50 ? "gentle" : "moderate",
      daysPerWeek: defaultDays,
      minsPerDay: prof.age >= 50 ? 20 : 30,
      jointCare: prof.age >= 50 ? "knee_safe" : "none",
      weekSchedule: buildWeekSchedule(defaultDays),
      catchUpMode: null,
      missedCount: 0,
      lastAdjustedNote: ""
    };
  }
  return prof;
}

function buildWeekSchedule(daysPerWeek = 5) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const activeIndicesByCount = {
    3: [0, 2, 4],
    4: [0, 1, 3, 5],
    5: [0, 1, 2, 3, 4],
    6: [0, 1, 2, 3, 4, 5]
  };
  const activeSet = new Set(activeIndicesByCount[daysPerWeek] || activeIndicesByCount[5]);
  return days.map((day, idx) => {
    if (!activeSet.has(idx)) return { day, status: "rest" };
    if (idx < 2) return { day, status: "done" };
    if (idx === 2 || (daysPerWeek === 4 && idx === 3)) return { day, status: "today" };
    return { day, status: "planned" };
  });
}

function computeMovePlanSummary(prof) {
  const mp = prof.movePlan || {};
  const curW = Number(prof.weightKg || 65);
  const tgtW = Number(prof.targetWeightKg || curW);
  const diff = Math.max(0, curW - tgtW);
  const weeksToGoal = mp.goal === "lose_weight" ? Math.max(4, Math.ceil(diff / 0.5)) : 8;
  const levelMult = mp.fitnessLevel === "active" ? 8.5 : mp.fitnessLevel === "moderate" ? 7 : mp.fitnessLevel === "beginner" ? 5.5 : 4.2;
  const dailyBurnEst = Math.round((mp.minsPerDay || 30) * levelMult);
  const goalLabels = {
    lose_weight: "Fat Loss & Tone",
    tone_lean: "Lean & Toned",
    build_strength: "Strength & Muscle",
    stay_active: "Active & Joint-Safe"
  };
  const splitLabels = {
    mat: "Home Circuits + Core",
    cardio: "Fat-Burn Cardio + Steps",
    dumbbells: "Dumbbell Strength + Tone",
    gym: "Full Gym Split + Cardio"
  };
  return {
    weeksToGoal,
    dailyBurnEst,
    goalLabel: goalLabels[mp.goal] || "Fat Loss & Tone",
    splitLabel: splitLabels[prof.equipment] || "Home Circuits + Core"
  };
}

function computeScientificTargets(prof) {
  const w = Number(prof.weightKg || 65);
  const h = Number(prof.heightCm || 170);
  const a = Number(prof.age || 28);
  const isMale = prof.gender === "male";
  const bmr = Math.round(10 * w + 6.25 * h - 5 * a + (isMale ? 5 : -161));
  const actMult = a >= 50 ? 1.35 : 1.45;
  const tdee = Math.round(bmr * actMult);
  const goalMode = prof.goalMode || "loss";
  const desiredDeficit =
    prof.desiredDeficitKcal != null
      ? Number(prof.desiredDeficitKcal)
      : goalMode === "loss"
      ? 400
      : goalMode === "gain"
      ? -250
      : 0;
  const safeMinKcal = isMale ? Math.max(1500, Math.round(bmr * 0.92)) : Math.max(1200, Math.round(bmr * 0.92));
  const rawBudgetKcal = Math.max(800, tdee - desiredDeficit);
  const kcal = rawBudgetKcal;
  const isUnsafeDeficit = rawBudgetKcal < safeMinKcal;

  const bt = (prof.bodyType || "Athletic").toLowerCase();
  let protPerKg = 1.6;
  let carbPct = 0.42;
  let fatPct = 0.28;
  let fiberG = 28;
  let bodyLabel = "Mesomorph / Balanced";
  let bodyNote = "Moderate carbs + steady protein for lean strength.";

  if (a >= 50) {
    protPerKg = 1.35;
    carbPct = 0.42;
    fatPct = 0.3;
    fiberG = 30;
    bodyLabel = "50+ Longevity & Bone Care";
    bodyNote = "Higher protein & calcium/D3 priority to protect muscle and bones.";
  } else if (bt.includes("lean") || bt.includes("ecto")) {
    protPerKg = 1.6;
    carbPct = 0.48;
    fatPct = 0.27;
    fiberG = 28;
    bodyLabel = "Ectomorph / Naturally Lean";
    bodyNote = "Higher complex carbs to fuel energy without losing weight.";
  } else if (bt.includes("endo") || bt.includes("curvy") || bt.includes("heavy")) {
    protPerKg = 1.7;
    carbPct = 0.32;
    fatPct = 0.32;
    fiberG = 34;
    bodyLabel = "Endomorph / Carb-Sensitive";
    bodyNote = "Higher protein & fiber with controlled carbs for steady fat loss.";
  }

  const proteinG = Math.round(w * protPerKg);
  const minProteinG = Math.round(w * 1.2);
  const minFatG = Math.round(w * 0.6);
  const minFiberG = 25;
  const proteinMaxG = Math.round(w * 2.1);
  const carbsG = Math.round((kcal * carbPct) / 4);
  const fatsG = Math.round((kcal * fatPct) / 9);
  const waterGlasses = Math.max(8, Math.round((w * 35) / 250));

  return {
    bmr,
    tdee,
    kcal,
    desiredDeficit,
    safeMinKcal,
    isUnsafeDeficit,
    minProteinG,
    minFatG,
    minFiberG,
    proteinG,
    proteinMaxG,
    carbsG,
    fatsG,
    fiberG,
    waterGlasses,
    bodyLabel,
    bodyNote,
    ironMg: isMale || a >= 50 ? "8–10 mg" : "18 mg",
    calciumMg: a >= 50 ? "1,200 mg" : "1,000 mg"
  };
}

function loadState() {
  let theme = "light";
  let lang = "en";
  let soundOn = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.theme === "dark" || parsed.theme === "light") theme = parsed.theme;
      if (parsed.lang) lang = parsed.lang;
      if (typeof parsed.soundOn === "boolean") soundOn = parsed.soundOn;
    }
  } catch {}
  const initialProfile = makeEmptyProfile("pending", "");
  return {
    profiles: [initialProfile],
    activeProfileId: initialProfile.id,
    tab: "today",
    lang,
    theme,
    onboarded: true,
    soundOn,
    kitchenFilter: "all",
    kitchenDietOnly: false,
    activeCircleId: "family",
    openedGroupId: null,
    circlesSubTab: "feed",
    feedFilter: "all",
    followingIds: [],
    stories: [],
    feedPosts: [],
    circles: [
      { id: "family", name: "Community & Family", desc: "Real-time member updates", posts: [] }
    ],
    communities: [
      { id: "family", name: "Daily Check-Ins", desc: "Share meals, steps & wins", members: 1, messages: [] }
    ],
    avatarImages: {},
    parentPreview: false,
    completedExercises: {},
    swappedExercises: {},
    bodyCheckins: {}
  };
}

function renderAvatar(id, fallbackLetter) {
  const img = state.avatarImages?.[id];
  return img ? `<img src="${img}" alt="Profile avatar" />` : escapeHtml(fallbackLetter || "R");
}

let cachedVoices = [];
function refreshVoices() {
  try {
    cachedVoices = window.speechSynthesis?.getVoices?.() || [];
  } catch {
    cachedVoices = [];
  }
}
refreshVoices();
if ("speechSynthesis" in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    refreshVoices();
    const picker = document.getElementById("voice-select-picker");
    if (picker && cachedVoices.length > 0) {
      const enVoices = cachedVoices.filter((v) => v.lang.startsWith("en") || v.name.toLowerCase().includes("riko"));
      const list = enVoices.length > 0 ? enVoices : cachedVoices.slice(0, 20);
      picker.innerHTML = `<option value="">Auto (Best Natural Voice)</option>` +
        list.map((v) => `<option value="${escapeHtml(v.name)}" ${state.preferredVoiceName === v.name ? "selected" : ""}>${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`).join("");
    }
  };
}

function pickCalmVoice() {
  try {
    const voices = cachedVoices.length > 0 ? cachedVoices : (window.speechSynthesis?.getVoices?.() || []);
    if (state.preferredVoiceName) {
      const exact = voices.find((v) => v.name === state.preferredVoiceName);
      if (exact) return exact;
    }
    const preferred = [
      "Riko", "Google Studio", "Natural", "Enhanced", "Premium", "Siri",
      "Google UK English Female", "Google US English", "Samantha", "Ava", "Zoe", "Karen", "Moira", "Serena", "Rishi", "Daniel"
    ];
    for (const key of preferred) {
      const match = voices.find((v) => v.name.toLowerCase().includes(key.toLowerCase()));
      if (match) return match;
    }
    return voices.find((v) => v.lang.startsWith("en")) || voices[0] || null;
  } catch {
    return null;
  }
}

function playBowlBell(freq = 396) {
  if (!state.soundOn) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    [freq, freq * 1.5].forEach((f, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.09 : 0.03, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 2.9);
    });
  } catch {
    // Optional audio
  }
}

function speakText(text, { rate = 0.76, pitch = 0.96, volume = 0.85 } = {}) {
  try {
    if (!("speechSynthesis" in window)) {
      showToast("Voice assistant not supported in this browser");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickCalmVoice();
    if (voice) utter.voice = voice;
    utter.rate = rate;
    utter.pitch = pitch;
    utter.volume = volume;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech errors
  }
}

function stopSpeech() {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    // Ignore
  }
}

let savedExternalPlaylist = "";

function openMusicSheet() {
  openSheet(
    `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <h3 style="margin:0; font-size:1.14rem; font-weight:800;">🎵 Music Apps</h3>
      <button class="pill-btn is-soft" id="music-close-btn" type="button">Done</button>
    </div>
    <p class="sub-copy" style="margin-bottom:12px;">Jump straight into Spotify, YouTube Music, or Apple Music for meditation, walks &amp; workouts.</p>

    <div class="stack-12" style="gap:8px; margin-bottom:12px;">
      <a class="exercise-card" href="https://open.spotify.com/search/indian%20meditation%20flute" target="_blank" rel="noopener" style="text-decoration:none;">
        <div class="exercise-anim-box" style="width:44px; height:44px;">🌿</div>
        <div style="flex:1; min-width:0;">
          <strong style="display:block; font-size:0.86rem;">Spotify · Calm &amp; Meditation</strong>
          <span style="font-size:0.73rem; color:var(--ink-muted);">Flute, rain &amp; deep focus mixes</span>
        </div>
        <span class="micro-badge">Open →</span>
      </a>

      <a class="exercise-card" href="https://open.spotify.com/search/bollywood%20workout%20mix" target="_blank" rel="noopener" style="text-decoration:none;">
        <div class="exercise-anim-box" style="width:44px; height:44px;">⚡</div>
        <div style="flex:1; min-width:0;">
          <strong style="display:block; font-size:0.86rem;">Spotify · Walk &amp; Gym Mix</strong>
          <span style="font-size:0.73rem; color:var(--ink-muted);">High-energy cardio &amp; strength playlists</span>
        </div>
        <span class="micro-badge">Open →</span>
      </a>

      <a class="exercise-card" href="https://music.youtube.com/search?q=indian+lofi+chill" target="_blank" rel="noopener" style="text-decoration:none;">
        <div class="exercise-anim-box" style="width:44px; height:44px;">🍵</div>
        <div style="flex:1; min-width:0;">
          <strong style="display:block; font-size:0.86rem;">YouTube Music · Kitchen Lo-Fi</strong>
          <span style="font-size:0.73rem; color:var(--ink-muted);">Relaxed cooking &amp; evening chai beats</span>
        </div>
        <span class="micro-badge">Open →</span>
      </a>

      <a class="exercise-card" href="https://music.apple.com/search?term=meditation%20relax" target="_blank" rel="noopener" style="text-decoration:none;">
        <div class="exercise-anim-box" style="width:44px; height:44px;">🎧</div>
        <div style="flex:1; min-width:0;">
          <strong style="display:block; font-size:0.86rem;">Apple Music · Mindfulness</strong>
          <span style="font-size:0.73rem; color:var(--ink-muted);">Calm ambient &amp; sleep playlists</span>
        </div>
        <span class="micro-badge">Open →</span>
      </a>
    </div>

    <div class="bento-card">
      <strong style="display:block; font-size:0.84rem; margin-bottom:6px;">🔗 Your Custom Playlist Link</strong>
      <div style="display:flex; gap:6px;">
        <input class="text-input" id="ext-playlist-input" placeholder="Paste Spotify / YT Music / Apple link..." value="${escapeHtml(savedExternalPlaylist)}" />
        <button class="pill-btn is-primary" id="open-ext-playlist-btn" type="button">Open</button>
      </div>
    </div>
    `,
    (panel) => {
      panel.querySelector("#music-close-btn").onclick = closeSheet;
      panel.querySelector("#open-ext-playlist-btn").onclick = () => {
        const val = panel.querySelector("#ext-playlist-input").value.trim();
        if (!val) return;
        savedExternalPlaylist = val;
        window.open(val.startsWith("http") ? val : `https://${val}`, "_blank", "noopener");
      };
    }
  );
}

let state = loadState();
let walkInterval = null;
let walkRunning = false;
let walkSec = 0;
let walkSessionSteps = 0;
let walkDistanceKm = 0;
let walkLastCoords = null;
let walkWatchId = null;
let walkRoutePts = [];
let recipeTimerInterval = null;
let breatheInterval = null;
let meditationTimer = null;
let meditationActive = false;

// Transient AI Snap state
let snapState = {
  mode: "meal",
  imageDataUrl: null,
  mimeType: "image/jpeg",
  hint: "",
  analyzing: false,
  apiSource: null,
  homeStyle: true,
  extraGhee: false,
  eatenPct: 100,
  privacyBlur: true,
  result: null,
  bodyAnalysis: null
};

// Transient Recipe Modal state
let modalRecipeState = {
  recipeId: null,
  servings: 1,
  stepIdx: 0,
  showTip: false,
  timerLeft: 0,
  timerRunning: false,
  animateLayers: true,
  basket: {}
};

function setTab(nextTab) {
  state.tab = nextTab;
  saveState();
  const main = document.getElementById("app-main");
  if (main) main.scrollTop = 0;
  render();
}

let syncTimer = null;
function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ theme: state.theme, lang: state.lang, soundOn: state.soundOn })
    );
  } catch {
    // Ignore storage quota issues on private tabs
  }
  if (authState.user && !authState.needsProfileSetup) {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      const prof = getProfile();
      if (!prof || prof.id !== authState.user.id) return;
      upsertMyProfileToDb(authState.user.id, prof).catch(() => {});
      const doneObj = state.completedExercises[prof.id] || {};
      const doneArr = Object.keys(doneObj).filter((k) => doneObj[k]);
      upsertTodayMetricsToDb(authState.user.id, {
        stepsToday: prof.stepsToday,
        waterGlasses: prof.waterGlasses,
        mood: prof.mood,
        completedExercises: doneArr,
        cycleSignals: prof.cycleSignals || []
      }).catch(() => {});
    }, 450);
  }
}

function getProfile() {
  return state.profiles.find((p) => p.id === state.activeProfileId) || state.profiles[0];
}

function getAgeTier(age) {
  if (age >= 50) return "senior";
  if (age >= 35) return "prime";
  return "youth";
}

function getGreetingKey() {
  const hr = new Date().getHours();
  if (hr < 12) return "greeting_morning";
  if (hr < 17) return "greeting_afternoon";
  return "greeting_evening";
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Gentle Web Audio chime (zero external audio dependencies)
let audioCtx = null;
function playChime(type = "tap") {
  if (!state.soundOn) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === "suspended") audioCtx.resume();

    const now = audioCtx.currentTime;
    const notes = type === "success" ? [523.25, 659.25, 783.99] : type === "timer" ? [587.33, 880] : [493.88];
    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.055, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.24);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.26);
    });
  } catch {
    // Audio optional
  }
}

// Particle burst inside phone shell
function burstParticles() {
  // Quiet luxury mode: tactile motion replaces toy confetti
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toast-pill");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 2500);
}

function getMealTotals(profile) {
  return profile.mealsToday.reduce(
    (acc, m) => {
      const kcal = m.kcal || 0;
      const protein = m.protein || 0;
      const fiber = m.fiber || 0;
      const carbs = m.carbs != null ? m.carbs : Math.max(0, Math.round(((kcal - protein * 4) * 0.55) / 4));
      const fat = m.fat != null ? m.fat : Math.max(0, Math.round((kcal - protein * 4 - carbs * 4) / 9));
      return {
        kcal: acc.kcal + kcal,
        protein: acc.protein + protein,
        fiber: acc.fiber + fiber,
        carbs: acc.carbs + carbs,
        fat: acc.fat + fat
      };
    },
    { kcal: 0, protein: 0, fiber: 0, carbs: 0, fat: 0 }
  );
}

function getRoomCopy(profile, totals) {
  const left = profile.dailyBudgetKcal - totals.kcal;
  if (totals.kcal < 200) return t(state.lang, "room_full_day");
  if (left > 520) return t(state.lang, "room_dinner_snack");
  if (left > 140) return t(state.lang, "room_light_snack");
  return t(state.lang, "room_complete");
}

function getCycleSummary(profile) {
  if (profile.gender !== "female") return null;
  if (profile.menopauseMode || profile.age >= 47) {
    return {
      mode: "menopause",
      badge: "Bone & Muscle Care",
      title: "50+ Menopause Vitality",
      body: "Focus on 1 bowl curd/paneer or dal every meal + gentle strength moves so bones, joints & hair stay strong."
    };
  }
  if (!profile.cycleTracking) return null;
  const d = profile.cycleDay || 14;
  if (d <= 5) {
    return {
      mode: "cycle",
      badge: `Day ${d} · Gentle Days`,
      title: "Period Comfort & Iron Care",
      body: "Keep workouts lighter (stretches/walk) and enjoy warm iron-rich dal, palak + lemon, or Besan Date Ladoo."
    };
  }
  if (d <= 15) {
    return {
      mode: "cycle",
      badge: `Day ${d} · High Energy`,
      title: "Strong & Fresh Window",
      body: "Great energy days! Push comfortably on your strength moves and enjoy crisp salads & home protein meals."
    };
  }
  return {
    mode: "cycle",
    badge: `Day ${d} · Craving Days`,
    title: "Pre-Period Sweet Cravings",
    body: "Totally normal to want sweets right now! Try our Ragi Cocoa Mug Cake instead of feeling guilty."
  };
}

function syncShellChrome() {
  const p = getProfile();
  document.body.setAttribute("data-theme", state.theme);
  document.body.setAttribute("data-calm", p.calmMode ? "true" : "false");

  const avatarEl = document.getElementById("header-avatar");
  const nameEl = document.getElementById("header-name");
  const stageEl = document.getElementById("header-stage");
  const langEl = document.getElementById("lang-label");
  const themeIconEl = document.getElementById("theme-icon");

  const equipLabel = p.equipment === "gym" ? "Full Gym" : p.equipment === "dumbbells" ? "Dumbbells" : p.equipment === "cardio" ? "Cardio" : "Home Workout";
  const tierLabel = p.age >= 50 ? "50+ Evergreen" : p.age >= 35 ? "Prime" : "Youth";

  if (avatarEl) avatarEl.innerHTML = renderAvatar(p.id, p.avatar);
  if (nameEl) nameEl.textContent = `${p.name} · ${p.age}`;
  if (stageEl) stageEl.textContent = `${tierLabel} · ${equipLabel}`;
  if (langEl) langEl.textContent = LANG_LABELS[state.lang];
  if (themeIconEl) {
    themeIconEl.innerHTML =
      state.theme === "dark"
        ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`
        : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z"/></svg>`;
  }

  // Sync bottom nav labels and active tab
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    node.textContent = t(state.lang, node.dataset.i18n);
  });
  document.querySelectorAll(".dock-btn, .dock-snap-fab").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
  });

  // Desktop preview helpers
  const deskTheme = document.getElementById("desktop-theme-btn");
  const deskCalm = document.getElementById("desktop-calm-btn");
  const deskSound = document.getElementById("desktop-sound-btn");
  if (deskTheme) deskTheme.classList.toggle("is-on", state.theme === "dark");
  if (deskCalm) deskCalm.classList.toggle("is-on", Boolean(p.calmMode));
  if (deskSound) {
    deskSound.textContent = state.soundOn ? "🔔 Chimes: On" : "🔕 Chimes: Off";
    deskSound.classList.toggle("is-on", state.soundOn);
  }

  const profGrid = document.getElementById("desktop-profile-pills");
  if (profGrid) {
    profGrid.innerHTML = state.profiles
      .map(
        (prof) => `
        <button class="helper-prof-btn ${prof.id === p.id ? "is-active" : ""}" data-switch-prof="${escapeHtml(prof.id)}" type="button">
          <strong>${escapeHtml(prof.name.split(" ")[0])} · ${prof.age}</strong>
          <span>${prof.gender === "female" ? (prof.age >= 50 ? "Menopause Care" : "Cycle Sync") : prof.age >= 50 ? "50+ Strength" : "Youth Gym"}</span>
        </button>`
      )
      .join("");
    profGrid.querySelectorAll("[data-switch-prof]").forEach((btn) => {
      btn.onclick = () => switchProfile(btn.dataset.switchProf);
    });
  }
}

function switchProfile(id) {
  state.activeProfileId = id;
  state.parentPreview = false;
  saveState();
  playChime("tap");
  render();
  const p = getProfile();
  showToast(`Switched to ${p.name} (${p.age} yrs)`);
}

// =====================================================================
// VIEW 1: TODAY (Phone Bento Dashboard inspired by Dribbble curves)
// =====================================================================
let stepsPeriod = "daily";

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function renderToday() {
  const p = getProfile();
  const totals = getMealTotals(p);
  const sci = computeScientificTargets(p);
  const doneMoveCount = Object.values(state.completedExercises?.[`${p.id}_${getTodayKey()}`] || {}).filter(Boolean).length;
  const activeBurnKcal = doneMoveCount * 55 + Math.round((p.stepsToday || 0) * 0.04);
  const totalBurnKcal = sci.tdee + activeBurnKcal;
  const deficitKcal = totalBurnKcal - totals.kcal;
  const netBudgetKcal = p.dailyBudgetKcal + activeBurnKcal;
  const energyPct = Math.min(100, Math.round((totals.kcal / netBudgetKcal) * 100));
  const proteinPct = Math.min(100, Math.round((totals.protein / p.proteinTargetG) * 100));
  const fiberPct = Math.min(100, Math.round((totals.fiber / p.fiberTargetG) * 100));
  const carbsTargetG = p.carbsTargetG || computeScientificTargets(p).carbsG;
  const carbsPct = Math.min(100, Math.round((totals.carbs / carbsTargetG) * 100));
  const vitaminsPct = Math.min(100, Math.round(fiberPct * 0.68 + Math.min(32, p.mealsToday.length * 10)));
  const proteinLeft = Math.max(0, p.proteinTargetG - totals.protein);
  const cycleCard = getCycleSummary(p);

  const hairNudge =
    proteinLeft > 22
      ? `Add paneer, dal or 2 eggs today.`
      : `Protein on track · Add 5 almonds.`;

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const maxStep = Math.max(...p.weeklySteps, p.stepsTarget, p.stepsToday);

  return `
    <div class="view-enter stack-12">
      <!-- WhatsApp/IG Family Circle Story Strip -->
      <div class="story-strip" aria-label="Family health updates">
        ${state.profiles
          .map(
            (prof) => `
          <button class="story-item" data-story-prof="${escapeHtml(prof.id)}" type="button">
            <span class="story-ring" style="${prof.id === p.id ? "" : "opacity:0.75"}">
              <span class="story-inner">${renderAvatar(prof.id, prof.avatar)}</span>
            </span>
            <span class="story-name">${escapeHtml(prof.name.split(" ")[0])}</span>
          </button>`
          )
          .join("")}
        <button class="story-item" id="story-to-circles" type="button">
          <span class="story-ring is-add">
            <span class="story-inner">+</span>
          </span>
          <span class="story-name">Circles</span>
        </button>
      </div>

      <!-- Display Greeting -->
      <div class="display-row">
        <div>
          <h2 class="display-title">${t(state.lang, getGreetingKey())}, <span class="serif-accent">${escapeHtml(p.name.split(" ")[0])}</span></h2>
        </div>
        <button class="pill-btn is-soft" id="today-add-prof-btn" type="button">+ Family</button>
      </div>

      <!-- Plate Budget & Precision Concentric Ring -->
      <section class="bento-card">
        <div class="card-head">
          <span class="card-kicker">${t(state.lang, "plate_title")}</span>
          <span class="micro-badge is-lime">${activeBurnKcal > 0 ? `+${activeBurnKcal} burned · ` : ""}${energyPct}% filled</span>
        </div>

        <div class="precision-ring-stage">
          <div class="precision-ring-wrap">
            <svg class="precision-ring-svg" viewBox="0 0 168 168" aria-hidden="true">
              <defs>
                <filter id="ringGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="0" stdDeviation="2.5" flood-color="rgba(212, 188, 132, 0.28)" />
                </filter>
              </defs>
              <!-- Outer Horology Bezel Tick Ring -->
              <circle cx="84" cy="84" r="80" fill="none" stroke="var(--ring-bezel)" stroke-width="1.5" stroke-dasharray="1.5 6.88"/>
              <!-- Outer: Calories (Champagne Oat) -->
              <circle cx="84" cy="84" r="69" fill="none" stroke="var(--ring-track)" stroke-width="7.5"/>
              <circle cx="84" cy="84" r="69" fill="none" stroke="var(--lavender)" stroke-width="7.5" stroke-linecap="round"
                filter="url(#ringGlow)"
                stroke-dasharray="${2 * Math.PI * 69}" stroke-dashoffset="${2 * Math.PI * 69 * (1 - energyPct / 100)}"
                style="transition: stroke-dashoffset 0.75s cubic-bezier(0.22, 1, 0.36, 1);"/>
              <!-- Middle: Protein (Matcha) -->
              <circle cx="84" cy="84" r="56" fill="none" stroke="var(--ring-track)" stroke-width="7.5"/>
              <circle cx="84" cy="84" r="56" fill="none" stroke="var(--matcha)" stroke-width="7.5" stroke-linecap="round"
                stroke-dasharray="${2 * Math.PI * 56}" stroke-dashoffset="${2 * Math.PI * 56 * (1 - proteinPct / 100)}"
                style="transition: stroke-dashoffset 0.75s cubic-bezier(0.22, 1, 0.36, 1);"/>
              <!-- Inner: Fiber (Honey Gold) -->
              <circle cx="84" cy="84" r="43" fill="none" stroke="var(--ring-track)" stroke-width="7.5"/>
              <circle cx="84" cy="84" r="43" fill="none" stroke="var(--terracotta)" stroke-width="7.5" stroke-linecap="round"
                stroke-dasharray="${2 * Math.PI * 43}" stroke-dashoffset="${2 * Math.PI * 43 * (1 - fiberPct / 100)}"
                style="transition: stroke-dashoffset 0.75s cubic-bezier(0.22, 1, 0.36, 1);"/>
            </svg>
            <div class="precision-ring-center">
              <strong>${totals.kcal}</strong>
              <span>KCAL TODAY</span>
            </div>
          </div>

          <div class="ring-legend-col">
            <div class="ring-stat-row">
              <span class="ring-stat-lbl"><span class="ring-stat-dot" style="background:var(--lavender);"></span>Calories</span>
              <strong style="font-size:0.84rem;">${energyPct}%</strong>
            </div>
            <div class="ring-stat-row">
              <span class="ring-stat-lbl"><span class="ring-stat-dot" style="background:var(--matcha);"></span>Protein</span>
              <strong style="font-size:0.84rem;">${totals.protein}g</strong>
            </div>
            <div class="ring-stat-row">
              <span class="ring-stat-lbl"><span class="ring-stat-dot" style="background:var(--terracotta);"></span>Fiber</span>
              <strong style="font-size:0.84rem;">${totals.fiber}g</strong>
            </div>
          </div>
        </div>

        <div style="margin:6px 0 14px; display:flex; justify-content:center; gap:8px; flex-wrap:wrap;">
          <button class="pill-btn is-primary" id="today-fill-gaps-btn" type="button">Meal Suggestions</button>
          <button class="pill-btn" id="today-snap-btn" type="button">Scan Plate</button>
          <button class="pill-btn is-soft" id="today-sci-targets-btn" type="button">${t(state.lang, "sci_targets_btn")}</button>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:10px 12px; border-radius:14px; background:var(--card-soft); margin-bottom:12px;">
          <div>
            <span style="display:block; font-size:0.6rem; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; color:var(--ink-muted);">Daily Calorie Deficit (Goal: ${sci.desiredDeficit >= 0 ? `−${sci.desiredDeficit}` : `+${Math.abs(sci.desiredDeficit)}`} kcal)</span>
            <strong style="font-size:0.92rem; color:${deficitKcal >= 0 ? "var(--matcha)" : "var(--terracotta)"};">
              ${deficitKcal >= 0 ? `−${deficitKcal.toLocaleString()} kcal deficit` : `+${Math.abs(deficitKcal).toLocaleString()} kcal surplus`}
            </strong>
          </div>
          <div style="text-align:right; font-size:0.68rem; color:var(--ink-muted);">
            <div>Burned: <strong style="color:var(--ink);">${totalBurnKcal.toLocaleString()}</strong></div>
            <div>Eaten: <strong style="color:var(--ink);">${totals.kcal.toLocaleString()}</strong></div>
          </div>
        </div>
        ${
          p.dailyBudgetKcal < sci.safeMinKcal
            ? `<button type="button" id="unsafe-budget-alert-btn" style="width:100%; text-align:left; margin-bottom:12px; padding:9px 12px; border-radius:12px; background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.4); color:#fca5a5; font-size:0.74rem; font-weight:600;">
                 Warning: ${p.dailyBudgetKcal} kcal is below your safe minimum (${sci.safeMinKcal} kcal). Tap to fix.
               </button>`
            : ""
        }

        <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:6px; padding-top:12px; border-top:1px solid var(--card-border);">
          ${[
            ["Cal", `${totals.kcal}`, `${energyPct}%`, "var(--lavender)"],
            ["Prot", `${totals.protein}g`, `${proteinPct}%`, "var(--matcha)"],
            ["Fiber", `${totals.fiber}g`, `${fiberPct}%`, "var(--terracotta)"],
            ["Carbs", `${totals.carbs}g`, `${carbsPct}%`, "#d9984a"],
            ["Vit", `${vitaminsPct}%`, `${vitaminsPct}%`, "#2eb886"]
          ]
            .map(
              ([lbl, val, pct, col]) => `
            <div style="text-align:center;">
              <div style="height:3px; border-radius:999px; background:var(--card-soft); overflow:hidden; margin-bottom:6px;">
                <div style="height:100%; width:${pct}; background:${col};"></div>
              </div>
              <strong style="display:block; font-size:0.78rem; font-weight:700;">${val}</strong>
              <span style="display:block; font-size:0.6rem; text-transform:uppercase; letter-spacing:0.06em; color:var(--ink-muted);">${lbl}</span>
            </div>`
            )
            .join("")}
        </div>
        <div style="margin-top:12px; padding-top:12px; border-top:1px solid var(--card-border);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:7px;">
            <span class="card-kicker" style="margin:0;">Hydration</span>
            <span style="font-size:0.72rem; font-weight:700; color:#38bdf8;">${Math.min(8, p.waterGlasses)} / 8 glasses</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(8, 1fr); gap:5px;">
            ${Array.from({ length: 8 }, (_, idx) => {
              const filled = idx < (p.waterGlasses || 0);
              return `<button type="button" data-set-water="${idx + 1}" aria-label="Set water to ${idx + 1} glasses" style="height:10px; border-radius:999px; border:0; cursor:pointer; transition:all 0.2s ease; ${
                filled ? "background:#38bdf8; box-shadow:0 0 8px rgba(56,189,248,0.45);" : "background:var(--card-soft);"
              }"></button>`;
            }).join("")}
          </div>
        </div>
      </section>

      <!-- 1 Smart Context-Aware Concierge Card -->
      ${(() => {
        const pendingMed = (p.medicines || []).find((m) => !m.taken);
        const hour = new Date().getHours();
        let kicker = "DAILY CONCIERGE";
        let title = "All Systems Balanced";
        let body = hairNudge;
        let ctaId = "open-wellness-inline-btn";
        let ctaLabel = "Wellness Hub →";

        if (cycleCard && (cycleCard.mode === "menopause" || (p.cycleDay || 0) >= 18 || (p.cycleDay || 0) <= 5)) {
          kicker = cycleCard.badge.toUpperCase();
          title = cycleCard.title;
          body = cycleCard.body;
          ctaId = cycleCard.mode === "cycle" ? "jump-sweet-fix-btn" : "jump-bone-move-btn";
          ctaLabel = cycleCard.mode === "cycle" ? "Healthy Sweet Swaps →" : "Safe Bone Moves →";
        } else if (pendingMed && hour >= 18) {
          kicker = "EVENING SUPPLEMENT CHECK";
          title = pendingMed.name;
          body = `${pendingMed.freq || "Daily"} · Scheduled ${pendingMed.time}`;
          ctaId = "open-wellness-inline-btn";
          ctaLabel = "Mark Taken →";
        } else if (p.stepsToday < p.stepsTarget && hour >= 19) {
          kicker = "EVENING RECOVERY";
          title = "10-Min Post-Dinner Walk";
          body = `${(p.stepsTarget - p.stepsToday).toLocaleString()} steps left to hit your daily goal.`;
          ctaId = "open-wellness-inline-btn";
          ctaLabel = "Wellness Hub →";
        }

        return `
        <section class="bento-card">
          <div class="card-head" style="margin-bottom:8px;">
            <span class="card-kicker">${escapeHtml(kicker)}</span>
            <button class="pill-btn is-soft" id="open-wellness-inline-btn" type="button" style="padding:4px 10px; font-size:0.68rem;">All Wellness</button>
          </div>
          <strong style="display:block; font-family:var(--font-serif); font-size:1.28rem; font-weight:400; margin-bottom:12px;">${escapeHtml(title)}</strong>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <button class="pill-btn is-primary" id="${ctaId}" type="button">${ctaLabel}</button>
            <button class="pill-btn is-soft" id="open-dietitian-inline-btn" type="button">Dietitian Plan</button>
          </div>
        </section>`;
      })()}

      <!-- Adaptive Steps + Daily / Weekly / Monthly Averages -->
      <section class="bento-card">
        <div class="card-head">
          <span class="card-kicker">${t(state.lang, "steps_title")}</span>
          <div style="display:flex; gap:4px; background:var(--card-soft); padding:3px; border-radius:999px; border:1px solid var(--card-border);">
            ${[
              ["daily", "Daily"],
              ["weekly", "Weekly"],
              ["monthly", "Monthly"]
            ]
              .map(
                ([sp, lbl]) => `
              <button type="button" data-steps-period="${sp}" style="padding:4px 9px; border-radius:999px; font-size:0.66rem; font-weight:700; ${
                  stepsPeriod === sp
                    ? "background:var(--ink); color:var(--card-bg); border:1px solid transparent;"
                    : "color:var(--ink-muted); border:1px solid transparent;"
                }">${lbl}</button>`
              )
              .join("")}
          </div>
        </div>

        ${(() => {
          const weekArr = p.weeklySteps.map((st, idx) => (idx === 5 ? p.stepsToday : st));
          const weeklyTotal = weekArr.reduce((a, b) => a + b, 0);
          const loggedDays = weekArr.filter((v) => v > 0).length;
          const weeklyAvg = loggedDays > 0 ? Math.round(weeklyTotal / loggedDays) : 0;
          const bestDay = Math.max(...weekArr, 0);
          const goalDaysHit = weekArr.filter((v) => v >= p.stepsTarget).length;
          const projectedMonthly = weeklyAvg * 30;
          const kmToday = (p.stepsToday * 0.00075).toFixed(1);
          const kcalWalk = Math.round(p.stepsToday * 0.04);

          if (stepsPeriod === "weekly") {
            return `
            <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:10px;">
              <div>
                <span class="big-num">${weeklyAvg.toLocaleString()}</span>
                <span class="unit-tag" style="color:var(--ink-muted);">avg / day</span>
              </div>
              <span class="micro-badge is-lime">Total: ${weeklyTotal.toLocaleString()}</span>
            </div>
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; margin-top:10px; padding:10px; border-radius:14px; background:var(--card-soft); border:1px solid var(--card-border);">
              <div><span style="display:block; font-size:0.62rem; color:var(--ink-muted);">WEEKLY AVG</span><strong style="font-size:0.84rem;">${weeklyAvg.toLocaleString()}</strong></div>
              <div><span style="display:block; font-size:0.62rem; color:var(--ink-muted);">BEST DAY</span><strong style="font-size:0.84rem;">${bestDay.toLocaleString()}</strong></div>
              <div><span style="display:block; font-size:0.62rem; color:var(--ink-muted);">GOAL</span><strong style="font-size:0.84rem;">${p.stepsTarget.toLocaleString()}</strong></div>
            </div>
            <div class="hatch-bars" aria-label="Weekly steps and sleep pattern">
              ${weekArr
                .map((val, idx) => {
                  const h1 = Math.max(16, Math.round((val / maxStep) * 76));
                  const h2 = Math.max(18, Math.round(((p.weeklySleep[idx] || 7) / 9) * 74));
                  const active = idx === 5 || val >= p.stepsTarget;
                  return `
                  <div class="hatch-col">
                    <div class="bar-pair">
                      <div class="bar-pill ${active ? "is-active-green" : ""}" style="height:${h1}px;" title="${val} steps"></div>
                      <div class="bar-pill ${idx === 5 ? "is-active-lav" : ""}" style="height:${h2}px;" title="${p.weeklySleep[idx]}h sleep"></div>
                    </div>
                    <span class="hatch-day">${days[idx]}</span>
                  </div>`;
                })
                .join("")}
            </div>`;
          }

          if (stepsPeriod === "monthly") {
            return `
            <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:10px;">
              <div>
                <span class="big-num">${projectedMonthly.toLocaleString()}</span>
                <span class="unit-tag" style="color:var(--ink-muted);">30-day pace (at ${weeklyAvg.toLocaleString()}/day)</span>
              </div>
              <span class="micro-badge is-lime">${goalDaysHit}/${loggedDays || 1} goal days</span>
            </div>
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; margin-top:10px; padding:10px; border-radius:14px; background:var(--card-soft); border:1px solid var(--card-border);">
              <div><span style="display:block; font-size:0.62rem; color:var(--ink-muted);">LOGGED AVG</span><strong style="font-size:0.84rem;">${weeklyAvg.toLocaleString()}</strong></div>
              <div><span style="display:block; font-size:0.62rem; color:var(--ink-muted);">7D TOTAL</span><strong style="font-size:0.84rem;">${weeklyTotal.toLocaleString()}</strong></div>
              <div><span style="display:block; font-size:0.62rem; color:var(--ink-muted);">GOAL HIT</span><strong style="font-size:0.84rem;">${goalDaysHit} / 7</strong></div>
            </div>`;
          }

          return `
          <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:10px;">
            <div>
              <span class="big-num">${p.stepsToday.toLocaleString()}</span>
              <span class="unit-tag" style="color:var(--ink-muted);">steps · ${kmToday} km · ${kcalWalk} kcal</span>
            </div>
            <button class="walk-chip" id="edit-step-goal-btn" type="button">Goal: ${p.stepsTarget.toLocaleString()}</button>
          </div>
          <div style="display:flex; gap:14px; margin-top:8px; font-size:0.72rem; color:var(--ink-muted);">
            <span>Logged Avg: <strong style="color:var(--ink);">${weeklyAvg.toLocaleString()}</strong></span>
            <span>7D Total: <strong style="color:var(--ink);">${weeklyTotal.toLocaleString()}</strong></span>
            <span>Hit: <strong style="color:var(--ink);">${goalDaysHit}/7</strong></span>
          </div>
          ${
            weeklyTotal === 0
              ? `<div style="margin:14px 0 4px; padding:14px; border-radius:14px; background:var(--card-soft); border:1px dashed var(--card-border); text-align:center; font-size:0.74rem; color:var(--ink-muted);">
                   Start your first live walk or add steps to light up your week.
                 </div>`
              : `<div class="hatch-bars" aria-label="Weekly steps pattern">
                  ${weekArr
                    .map((val, idx) => {
                      const h1 = Math.max(14, Math.round((val / maxStep) * 68));
                      const active = idx === 5 || val >= p.stepsTarget;
                      return `
                      <div class="hatch-col">
                        <div class="bar-pair">
                          <div class="bar-pill ${active ? "is-active-green" : ""}" style="height:${h1}px; width:14px;" title="${val} steps"></div>
                        </div>
                        <span class="hatch-day">${days[idx]}</span>
                      </div>`;
                    })
                    .join("")}
                </div>`
          }`;
        })()}

        ${
          walkRunning || walkSec > 0
            ? `
          <div style="margin-top:12px; padding:12px; border-radius:16px; background:var(--matcha-soft); border:1px solid var(--card-border);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <span style="font-size:0.62rem; font-weight:800; letter-spacing:0.12em; color:var(--matcha);">
                ${walkRunning ? "● LIVE STRAVA TRACKING" : "⏸ SESSION PAUSED"}
              </span>
              <span style="font-size:0.66rem; color:var(--ink-muted);" id="strava-gps-status">${walkWatchId ? "GPS Locked" : (location.protocol !== "https:" && location.hostname !== "127.0.0.1" && location.hostname !== "localhost" ? "Stride Sensor (HTTPS for GPS)" : "Stride Sensor")}</span>
            </div>
            <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:6px; text-align:center;">
              <div>
                <span style="display:block; font-size:0.58rem; color:var(--ink-muted);">TIME</span>
                <strong id="strava-time" style="font-size:0.9rem;">${String(Math.floor(walkSec / 60)).padStart(2, "0")}:${String(walkSec % 60).padStart(2, "0")}</strong>
              </div>
              <div>
                <span style="display:block; font-size:0.58rem; color:var(--ink-muted);">DIST</span>
                <strong id="strava-dist" style="font-size:0.9rem;">${walkDistanceKm.toFixed(2)} km</strong>
              </div>
              <div>
                <span style="display:block; font-size:0.58rem; color:var(--ink-muted);">PACE</span>
                <strong id="strava-pace" style="font-size:0.9rem;">${walkDistanceKm > 0.02 ? `${Math.floor((walkSec / 60) / walkDistanceKm)}:${String(Math.round(((walkSec / 60) / walkDistanceKm % 1) * 60)).padStart(2, "0")}` : "--:--"}</strong>
              </div>
              <div>
                <span style="display:block; font-size:0.58rem; color:var(--ink-muted);">STEPS</span>
                <strong id="strava-steps" style="font-size:0.9rem;">+${walkSessionSteps}</strong>
              </div>
            </div>
            <div style="display:flex; gap:8px; margin-top:10px;">
              <button class="walk-chip ${walkRunning ? "is-live" : ""}" id="toggle-live-walk-btn" type="button" style="flex:1;">
                ${walkRunning ? "Pause" : "Resume"}
              </button>
              <button class="walk-chip" id="finish-live-walk-btn" type="button" style="flex:1; background:var(--matcha); color:#fff; border-color:transparent;">
                Finish &amp; Save
              </button>
            </div>
          </div>`
            : `
          <div style="display:flex; gap:8px; margin-top:14px; flex-wrap:wrap;">
            <button class="walk-chip" id="toggle-live-walk-btn" type="button" style="flex:1;">Start Live Track</button>
            <button class="walk-chip" data-add-steps="1000" type="button" style="flex:1;">+1,000 Steps</button>
            <button class="walk-chip" id="edit-step-goal-btn-foot" type="button">Set Goal</button>
          </div>`
        }
      </section>

      <!-- Medicine & Supplement Tracker -->
      <section class="bento-card">
        <div class="card-head">
          <span class="card-kicker">💊 Enrolled Medicines &amp; Schedule</span>
          <button class="pill-btn is-soft" id="add-med-btn" type="button">+ Enroll</button>
        </div>
        <div class="stack-12" style="gap:7px;">
          ${(p.medicines || [])
            .map(
              (med) => `
            <div class="med-row ${med.taken ? "is-taken" : ""}">
              <button data-toggle-med="${escapeHtml(med.id)}" type="button" style="flex:1; display:flex; align-items:center; gap:10px; text-align:left; min-width:0;">
                <span class="med-check">${med.taken ? "✓" : ""}</span>
                <div style="min-width:0;">
                  <strong style="display:block; font-size:0.83rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(med.name)}</strong>
                  <span style="font-size:0.71rem; color:var(--ink-muted);">${escapeHtml(med.freq || "Daily")} · ${escapeHtml(med.time)}</span>
                </div>
              </button>
              <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                <span class="micro-badge">${escapeHtml(med.freq || "Daily")}</span>
                <button class="pill-btn" data-del-med="${escapeHtml(med.id)}" type="button" style="padding:3px 7px; font-size:0.7rem;" title="Remove medicine">✕</button>
              </div>
            </div>`
            )
            .join("")}
        </div>
      </section>

      <!-- Logged Meals Today -->
      <section class="bento-card">
        <div class="card-head">
          <span class="card-kicker">🍽️ ${t(state.lang, "logged_today_title")}</span>
          <button class="pill-btn is-soft" id="quick-log-jump" type="button">${t(state.lang, "add_quick_meal")}</button>
        </div>
        <div class="stack-12" style="gap:8px;">
          ${
            p.mealsToday.length === 0
              ? `<p class="sub-copy">No meals logged yet today — tap Snap or pick a chef recipe in Kitchen!</p>`
              : p.mealsToday
                  .map(
                    (m) => `
                <div class="scan-item-row">
                  <div style="min-width:0;">
                    <strong style="display:block; font-size:0.84rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(m.title)}</strong>
                    <span style="font-size:0.71rem; color:var(--ink-muted);">${escapeHtml(m.time)} · ${escapeHtml(m.tag || "Home Food")} · ${m.protein}g strength fuel</span>
                  </div>
                  <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                    <span class="mini-chip is-green">${m.kcal} kcal</span>
                    <button class="pill-btn" data-del-meal="${escapeHtml(m.id)}" type="button" style="padding:4px 8px;">✕</button>
                  </div>
                </div>`
                  )
                  .join("")
          }
        </div>
      </section>
    </div>
  `;
}

// =====================================================================
// VIEW 2: KITCHEN (3D Animated Budget Recipes + Gap Filler + Cravings)
// =====================================================================
let recipeSearchQuery = "";
let webRecipes = [];
let webSearching = false;

function getRecipePhotoUrl(r) {
  return r.photoUrl || `./assets/recipes/${r.id}.jpg`;
}

function getAllRecipes() {
  return [...dbRecipes, ...webRecipes];
}

function getFilteredRecipes(p) {
  const q = recipeSearchQuery.trim().toLowerCase();
  return getAllRecipes().filter((r) => {
    if (!r.isWeb && state.kitchenDietOnly) {
      if (p.diet === "veg" && r.diet !== "veg") return false;
      if (p.diet === "egg" && r.diet === "nonveg") return false;
    }
    if (state.kitchenFilter === "under30" && r.prepMins > 10) return false;
    if (state.kitchenFilter === "nonveg" && r.diet !== "nonveg") return false;
    if (state.kitchenFilter === "veg" && r.diet !== "veg") return false;
    if (state.kitchenFilter === "hair" && !r.tags.includes("hair")) return false;
    if (state.kitchenFilter === "nocook" && !r.tags.includes("nocook")) return false;
    if (state.kitchenFilter === "global" && !r.tags.includes("global") && !r.isWeb) return false;
    if (state.kitchenFilter === "dessert" && r.category !== "dessert") return false;
    if (state.kitchenFilter === "main" && r.category !== "main") return false;
    if (state.kitchenFilter === "snack" && r.category !== "snack") return false;
    if (q) {
      const hay = `${r.title} ${r.plainTag} ${r.hairNote} ${r.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function formatRecipeEyebrow(r) {
  if (r.isWeb) return `GLOBAL DISCOVERY · ${String(r.plainTag || "WORLD RECIPE").replace(/[^\x20-\x7E]/g, "").trim().toUpperCase()}`;
  const cat = String(r.category || "dish").toUpperCase();
  const cleanTag = String(r.plainTag || "")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/₹\s*\d+/g, "")
    .replace(/Super Budget/gi, "High Protein")
    .split("·")
    .map((s) => s.trim())
    .find(Boolean);
  return cleanTag ? `${cat} · ${cleanTag.toUpperCase()}` : `${cat} · ${r.protein}G PROTEIN`;
}

function renderAtelierRecipeCard(r, { isHero = false, eyebrow, subtitle } = {}) {
  const cardEyebrow = eyebrow || formatRecipeEyebrow(r);
  const cleanReplaces = String(r.replaces || "").replace(/\s*\([^)]*₹[^)]*\)/g, "").trim();
  const cardSub = subtitle || `${r.protein}g protein · ${r.kcal} kcal — swaps ${cleanReplaces}`;
  return `
    <${isHero ? "section" : "article"} class="atelier-hero-card ${isHero ? "" : "atelier-grid-card "}recipe-3d-card" data-open-recipe-card="${escapeHtml(r.id)}">
      <img class="atelier-hero-bg" src="${escapeHtml(getRecipePhotoUrl(r))}" alt="${escapeHtml(r.title)}" loading="lazy" />
      <div class="atelier-hero-scrim"></div>
      <div class="recipe-sheen" aria-hidden="true"></div>
      <div class="atelier-hero-content">
        <div class="atelier-meta-row">
          <span class="atelier-eyebrow">${escapeHtml(cardEyebrow)}</span>
          <span class="atelier-prep-time">${r.prepMins} min</span>
        </div>
        <h3 class="atelier-hero-title">${escapeHtml(r.title)}</h3>
        <p class="atelier-hero-sub">${escapeHtml(cardSub)}</p>
        <button class="pill-btn atelier-cta-btn" data-open-recipe="${escapeHtml(r.id)}" type="button">
          Prepare Dish →
        </button>
      </div>
    </${isHero ? "section" : "article"}>`;
}

function renderKitchenCardsHtml(list) {
  if (list.length === 0) {
    return `<div class="bento-card"><p class="sub-copy">No local match — tap <strong>Global Web</strong> next to search to discover global recipes live!</p></div>`;
  }
  return list.map((r) => renderAtelierRecipeCard(r)).join("");
}

function renderKitchen() {
  const p = getProfile();
  const totals = getMealTotals(p);
  const proteinLeft = Math.max(0, p.proteinTargetG - totals.protein);
  const kcalLeft = Math.max(0, p.dailyBudgetKcal - totals.kcal);
  const filtered = getFilteredRecipes(p);

  // Pick smart household gap-filler recommendation
  const gapPick =
    p.mood === "Craving Sweet" || (p.gender === "female" && (p.cycleDay || 0) >= 18)
      ? RECIPES.find((r) => r.id === "ragi-mug-cake")
      : proteinLeft > 20
      ? RECIPES.find((r) => r.id === "soya-keema-bowl")
      : RECIPES.find((r) => r.id === "makhana-chana-crunch");

  return `
    <div class="view-enter stack-12">
      <div class="display-row">
        <div>
          <h2 class="display-title">${t(state.lang, "kitchen_title")} <span class="serif-accent">Studio</span></h2>
          <p class="sub-copy">${t(state.lang, "kitchen_sub")}</p>
        </div>
      </div>

      <!-- Atelier Full-Bleed Concierge Hero -->
      ${
        gapPick
          ? renderAtelierRecipeCard(gapPick, {
              isHero: true,
              eyebrow: "CHEF'S CONCIERGE · MACRO MATCH",
              subtitle:
                proteinLeft > 18
                  ? `${gapPick.protein}g protein · ${gapPick.kcal} kcal — tailored for your remaining ${proteinLeft}g protein target.`
                  : `${gapPick.protein}g protein · ${gapPick.fiber}g fiber — light, balanced finish for tonight.`
            })
          : ""
      }

      <!-- Search + Live Global Web Search + Filters -->
      <div style="display:flex; gap:8px; align-items:center;">
        <input
          type="search"
          id="kitchen-search-input"
          class="text-input"
          placeholder="Search Indian & Global (tiramisu, prawns, paneer)..."
          value="${escapeHtml(recipeSearchQuery)}"
          style="flex:1; padding:10px 14px; font-size:0.8rem; border-radius:999px;"
        />
        <button class="pill-btn is-terracotta" id="web-recipe-search-btn" type="button" style="padding:10px 14px;">
          ${webSearching ? "..." : "Global Web"}
        </button>
      </div>

      <div class="filter-scroll" role="tablist" aria-label="Recipe filters">
        ${[
          ["all", `All (${getAllRecipes().length})`],
          ["nonveg", "Non-Veg"],
          ["veg", "Veg"],
          ["global", "Global"],
          ["hair", "Hair & Skin"],
          ["under30", "Light Prep"],
          ["nocook", "No-Cook"],
          ["dessert", "Desserts"],
          ["main", "Mains"],
          ["snack", "Snacks"]
        ]
          .map(
            ([id, label]) => `
          <button class="filter-pill ${state.kitchenFilter === id ? "is-active" : ""}" data-kfilter="${id}" type="button">${label}</button>`
          )
          .join("")}
        <button class="filter-pill ${state.kitchenDietOnly ? "is-active" : ""}" id="toggle-diet-filter" type="button">
          ${state.kitchenDietOnly ? (p.diet === "veg" ? "Veg Only" : p.diet === "egg" ? "Veg + Egg" : "My Diet") : "All Diets"}
        </button>
      </div>

      <!-- Clean Recipe Cards -->
      <div class="recipe-grid" id="kitchen-recipe-grid">
        ${renderKitchenCardsHtml(filtered)}
      </div>
    </div>
  `;
}

// =====================================================================
// VIEW 3: SNAP (AI Meal Photo Scanner + Label + Private Body Check-In)
// =====================================================================
function renderSnap() {
  const p = getProfile();
  return `
    <div class="view-enter stack-12">
      <!-- Mode Switch -->
      <div class="filter-scroll">
        <button class="filter-pill ${snapState.mode === "meal" ? "is-active" : ""}" data-snap-mode="meal" type="button">Meal Plate</button>
        <button class="filter-pill ${snapState.mode === "label" ? "is-active" : ""}" data-snap-mode="label" type="button">Packet Label</button>
        <button class="filter-pill ${snapState.mode === "body" ? "is-active" : ""}" data-snap-mode="body" type="button">Body Check-In</button>
      </div>

      ${
        snapState.mode === "body"
          ? renderBodySnapSection(p)
          : renderMealSnapSection(p)
      }
    </div>
  `;
}

function renderMealSnapSection(p) {
  const res = snapState.result;
  // Compute scaled totals with Ghar vs Restaurant & Ghee modifiers + eatenPct
  let scaledTotals = { kcal: 0, protein: 0, fiber: 0 };
  let computedItems = [];
  if (res) {
    const oilFactor = snapState.homeStyle ? 1 : 1.24;
    const gheeKcal = snapState.extraGhee ? 45 : 0;
    const pct = snapState.eatenPct / 100;
    computedItems = res.items.map((it) => {
      const m = it.mult ?? 1;
      const itemKcal = Math.round(it.kcal * m * oilFactor * pct);
      const itemProt = Math.round(it.protein * m * pct);
      const itemFib = Math.round(it.fiber * m * pct);
      scaledTotals.kcal += itemKcal;
      scaledTotals.protein += itemProt;
      scaledTotals.fiber += itemFib;
      return { ...it, mult: m, itemKcal, itemProt };
    });
    scaledTotals.kcal += Math.round(gheeKcal * pct);
  }

  return `
    <section class="snap-dropzone">
      ${
        snapState.imageDataUrl
          ? `<div class="snap-preview-box">
               <img src="${snapState.imageDataUrl}" alt="Uploaded meal preview" />
               ${snapState.analyzing ? `<div class="scan-beam"></div>` : ""}
             </div>`
          : `<div class="biometric-frame" aria-hidden="true">
               <span class="bio-corner tl"></span>
               <span class="bio-corner tr"></span>
               <span class="bio-corner bl"></span>
               <span class="bio-corner br"></span>
               <div class="bio-scan-line"></div>
               <span class="bio-label">${snapState.mode === "label" ? "Align Nutrition Label" : "Align Plate in Frame"}</span>
             </div>
             <strong style="display:block; font-family:var(--font-serif); font-size:1.4rem; font-weight:400; margin-bottom:14px;">Capture Your ${snapState.mode === "label" ? "Label" : "Plate"}</strong>`
      }

      <input type="file" id="meal-file-input" accept="image/*" capture="environment" class="hidden" />
      <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
        <button class="pill-btn" id="trigger-meal-upload" type="button" style="background:rgba(228,228,231,0.18); color:#f6f2e9; border-color:rgba(228,228,231,0.45); padding:10px 18px;">Open Camera / Library</button>
        ${
          snapState.imageDataUrl
            ? `<button class="pill-btn is-primary" id="run-meal-scan-btn" type="button">${snapState.analyzing ? "Analyzing..." : "Analyze Photo"}</button>`
            : ""
        }
      </div>

      <div style="margin-top:14px;">
        <input
          type="text"
          id="meal-hint-input"
          class="text-input"
          placeholder="Optional note (e.g. 2 phulkas, less oil)"
          value="${escapeHtml(snapState.hint)}"
        />
      </div>

      <div style="margin-top:16px; text-align:left;">
        <span style="display:block; font-size:0.62rem; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; color:rgba(246,242,233,0.55); margin-bottom:6px;">Sample Plates</span>
        <div class="filter-wrap">
          ${MEAL_SCAN_PRESETS.map(
            (pre) => `<button class="filter-pill" data-demo-scan="${escapeHtml(pre.id)}" type="button">${escapeHtml(pre.label.replace(/^[^\w\s]+/, "").trim())}</button>`
          ).join("")}
        </div>
      </div>
    </section>

    ${
      res
        ? `
      <section class="bento-card view-enter">
        <div class="card-head">
          <span class="micro-badge">${escapeHtml(snapState.apiSource || "Smart Demo Mode")}</span>
          <span class="micro-badge is-terra">${escapeHtml(res.confidence || "Estimated")}</span>
        </div>

        <h3 style="margin:0 0 6px; font-size:1.12rem; font-weight:800;">${escapeHtml(res.dishName)}</h3>
        <div style="display:flex; align-items:baseline; gap:10px; margin-bottom:8px;">
          <span class="big-num">${scaledTotals.kcal}</span>
          <span class="unit-tag">kcal · ${scaledTotals.protein}g protein · ${scaledTotals.fiber}g fiber</span>
        </div>

        <p style="margin:0 0 10px; font-size:0.8rem; line-height:1.4; color:var(--ink-muted);">${escapeHtml(res.plainVerdict)}</p>
        <p style="margin:0 0 12px; font-size:0.76rem; color:var(--matcha); font-weight:700;">🌿 ${escapeHtml(res.hairTip)}</p>

        <!-- Indian Kitchen 1-Tap Modifiers -->
        <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">
          <button class="filter-pill ${snapState.homeStyle ? "is-active" : ""}" id="mod-ghar-btn" type="button">🏠 Ghar ka Khana</button>
          <button class="filter-pill ${!snapState.homeStyle ? "is-active" : ""}" id="mod-rest-btn" type="button">🍛 Restaurant / Rich Oil</button>
          <button class="filter-pill ${snapState.extraGhee ? "is-active" : ""}" id="mod-ghee-btn" type="button">🧈 + Ghee on Roti</button>
        </div>

        <!-- Editable Items -->
        <div class="stack-12" style="gap:7px; margin-bottom:12px;">
          ${computedItems
            .map(
              (it, idx) => `
            <div class="scan-item-row">
              <div style="min-width:0;">
                <strong style="display:block; font-size:0.82rem;">${escapeHtml(it.name)}</strong>
                <span style="font-size:0.71rem; color:var(--ink-muted);">${escapeHtml(it.portion)} · ${it.itemKcal} kcal · ${it.itemProt}g protein</span>
              </div>
              <div class="qty-stepper">
                <button type="button" data-item-step="${idx}" data-delta="-0.5">−</button>
                <span>${it.mult}×</span>
                <button type="button" data-item-step="${idx}" data-delta="0.5">+</button>
              </div>
            </div>`
            )
            .join("")}
        </div>

        <!-- How much did you eat slider -->
        <div style="background:var(--card-soft); padding:10px 12px; border-radius:16px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; font-size:0.76rem; font-weight:700; margin-bottom:6px;">
            <span>How much of this plate did you finish?</span>
            <span>${snapState.eatenPct}%</span>
          </div>
          <input type="range" id="eaten-pct-slider" min="25" max="100" step="25" value="${snapState.eatenPct}" style="width:100%; accent-color:var(--matcha);" />
        </div>

        <div style="display:flex; gap:8px;">
          <button class="pill-btn is-primary" id="log-scanned-meal-btn" type="button" style="flex:1;">✅ Log to ${escapeHtml(p.name)}'s Day</button>
          <button class="pill-btn is-soft" id="log-and-share-meal-btn" type="button">💬 + Circle</button>
        </div>
      </section>`
        : ""
    }
  `;
}

function renderBodySnapSection(p) {
  const b = snapState.bodyAnalysis;
  const savedCount = (state.bodyCheckins[p.id] || []).length;
  return `
    <section class="snap-dropzone">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
        <span style="font-size:0.62rem; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; color:rgba(246,242,233,0.6);">On-Device Private</span>
        <button class="pill-btn" id="toggle-body-blur" type="button" style="background:rgba(255,255,255,0.08); color:#f6f2e9; border-color:rgba(255,255,255,0.14); padding:5px 10px; font-size:0.68rem;">${snapState.privacyBlur ? "Unblur Preview" : "Blur Photo"}</button>
      </div>

      ${
        snapState.imageDataUrl
          ? `<div class="snap-preview-box ${snapState.privacyBlur ? "is-blurred" : ""}">
               <img src="${snapState.imageDataUrl}" alt="Private posture and progress check-in" />
               ${snapState.analyzing ? `<div class="scan-beam"></div>` : ""}
             </div>`
          : `<div class="biometric-frame" aria-hidden="true">
               <span class="bio-corner tl"></span>
               <span class="bio-corner tr"></span>
               <span class="bio-corner bl"></span>
               <span class="bio-corner br"></span>
               <div class="bio-scan-line"></div>
               <span class="bio-label">Align Posture in Frame</span>
             </div>
             <strong style="display:block; font-family:var(--font-serif); font-size:1.4rem; font-weight:400; margin-bottom:14px;">Posture &amp; Shape Check-In</strong>`
      }

      <input type="file" id="body-file-input" accept="image/*" class="hidden" />
      <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
        <button class="pill-btn" id="trigger-body-upload" type="button" style="background:rgba(228,228,231,0.18); color:#f6f2e9; border-color:rgba(228,228,231,0.45);">Upload Front / Side</button>
        <button class="pill-btn is-primary" id="run-body-demo-btn" type="button">Analyze Posture</button>
      </div>
    </section>

    ${
      b
        ? `
      <section class="bento-card view-enter">
        <div class="card-head">
          <span class="card-kicker">✨ Shape &amp; Posture Insight</span>
          <span class="micro-badge">Saved Check-Ins: ${savedCount}</span>
        </div>
        <h3 style="margin:0 0 6px; font-size:1rem; font-weight:800;">${escapeHtml(b.frameLabel)}</h3>
        <p style="margin:0 0 10px; font-size:0.8rem; line-height:1.45; color:var(--ink-muted);">${escapeHtml(b.summary)}</p>
        <div class="stack-12" style="gap:6px;">
          <div class="scan-item-row">
            <span style="font-size:0.78rem;"><strong>🍲 Plate Focus:</strong> ${escapeHtml(b.foodFocus)}</span>
          </div>
          <div class="scan-item-row">
            <span style="font-size:0.78rem;"><strong>💪 Move Focus:</strong> ${escapeHtml(b.moveFocus)}</span>
          </div>
        </div>
      </section>`
        : ""
    }
  `;
}

// =====================================================================
// VIEW 4: MOVE COACH (Age-Adaptive + Equipment Filter + 1-Tap Swaps)
// =====================================================================
function getExerciseSvg(type) {
  if (type === "squat") {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10h10M9 10v8a3 3 0 0 0 6 0v-8"/><circle cx="12" cy="5.5" r="2"/><path d="M5 10h2M17 10h2"/></svg>`;
  }
  if (type === "push") {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M6 8v8M18 8v8M3 10v4M21 10v4"/></svg>`;
  }
  if (type === "row") {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17l4-4 4 3 6-7"/><path d="M15 9h3v3"/><circle cx="12" cy="12" r="9" stroke-opacity="0.22"/></svg>`;
  }
  if (type === "walk") {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2.5-5 4 10 2.5-5h5"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2"/></svg>`;
}

const TRAINER_DAILY_SPLITS = {
  full_burn: {
    label: "Full Body Fat-Burn",
    youth: {
      mat: [
        { id: "tb_jj", name: "Incline / Tempo Jumping Jacks", reps: "3 × 40s", target: "Warm-Up · Heart Rate", anim: "walk", swaps: ["Marching High Knees", "Step-Out Jacks"] },
        { id: "tb_sq", name: "Tempo Bodyweight Squats", reps: "3 × 15", target: "Quads & Glutes", anim: "squat", swaps: ["Box Squats", "Wall Sit 35s"] },
        { id: "tb_pu", name: "Push-Up to Shoulder Tap", reps: "3 × 10", target: "Chest, Arms & Core", anim: "push", swaps: ["Incline Knee Push-Up", "Wall Push-Up"] },
        { id: "tb_mc", name: "Controlled Mountain Climbers", reps: "3 × 30s", target: "Lower Belly & Cardio", anim: "walk", swaps: ["Standing Knee-to-Elbow", "Dead Bug"] }
      ],
      dumbbells: [
        { id: "tb_gs", name: "Dumbbell Goblet Squat", reps: "3 × 12", target: "Legs & Core", anim: "squat", swaps: ["Bodyweight Squat", "Split Squat"] },
        { id: "tb_th", name: "Dumbbell Thrusters", reps: "3 × 10", target: "Full Body Burn", anim: "push", swaps: ["Overhead Press", "Front Raise"] },
        { id: "tb_rw", name: "Bent-Over Dumbbell Row", reps: "3 × 12", target: "Upper Back & Posture", anim: "row", swaps: ["Single-Arm Bench Row", "Band Pull-Apart"] },
        { id: "tb_sw", name: "Dumbbell Suitcase March", reps: "3 × 35s", target: "Obliques & Grip", anim: "walk", swaps: ["Side Plank", "Russian Twist"] }
      ],
      gym: [
        { id: "tb_lp", name: "Leg Press", reps: "3 × 12", target: "Quads & Glutes", anim: "squat", swaps: ["Goblet Squat", "Hack Squat"] },
        { id: "tb_cp", name: "Chest Press Machine", reps: "3 × 12", target: "Chest & Triceps", anim: "push", swaps: ["Dumbbell Bench Press", "Incline Push-Up"] },
        { id: "tb_pd", name: "Lat Pulldown", reps: "3 × 12", target: "Back & Arms", anim: "row", swaps: ["Seated Cable Row", "Assisted Pull-Up"] },
        { id: "tb_iw", name: "12% Incline Treadmill Walk", reps: "15 min", target: "Fat Oxidation", anim: "walk", swaps: ["Rowing Machine 12m", "Elliptical 15m"] }
      ],
      cardio: [
        { id: "tb_bw", name: "Brisk Interval Walk / Jog", reps: "20 min", target: "Aerobic Base", anim: "walk", swaps: ["Outdoor Power Walk", "Spot Jog"] },
        { id: "tb_st", name: "Stair Climbs / Step-Ups", reps: "4 × 2 min", target: "Legs & Stamina", anim: "squat", swaps: ["Low Step March", "Shadow Boxing"] },
        { id: "tb_pl", name: "Forearm Plank Hold", reps: "3 × 35s", target: "Core Endurance", anim: "push", swaps: ["Knee Plank", "Bird Dog"] }
      ]
    },
    senior: [
      { id: "sr_st", name: "Chair Sit-to-Stand", reps: "3 × 10", target: "Legs & Independence", anim: "squat", swaps: ["Supported Counter Squat", "Seated Leg Extension"] },
      { id: "sr_wp", name: "Wall Push-Ups", reps: "3 × 12", target: "Chest & Shoulders", anim: "push", swaps: ["Kitchen Counter Push-Up", "Seated Arm Press"] },
      { id: "sr_br", name: "Water-Bottle / Band Rows", reps: "3 × 12", target: "Upper Back & Posture", anim: "row", swaps: ["Seated Towel Pull", "Shoulder Blade Squeeze"] },
      { id: "sr_wk", name: "Indoor Brisk Walk", reps: "15 min", target: "Heart & Joints", anim: "walk", swaps: ["Heel-to-Toe Balance Walk", "Seated March"] }
    ]
  },
  upper_core: {
    label: "Upper Body & Core",
    youth: {
      mat: [
        { id: "uc_pu", name: "Tempo Push-Ups (3s lower)", reps: "3 × 10", target: "Chest & Triceps", anim: "push", swaps: ["Incline Push-Up", "Knee Push-Up"] },
        { id: "uc_yk", name: "Prone Y-T-W Raises", reps: "3 × 12", target: "Posture & Rear Delts", anim: "row", swaps: ["Wall Angels", "Band Face Pull"] },
        { id: "uc_pk", name: "Pike Shoulder Push-Ups", reps: "3 × 8", target: "Shoulders & Upper Arms", anim: "push", swaps: ["Arm Circles", "Wall Handstand Hold"] },
        { id: "uc_db", name: "Slow Dead Bug", reps: "3 × 12", target: "Deep Core & Lower Back", anim: "walk", swaps: ["Forearm Plank", "Hollow Hold"] }
      ],
      dumbbells: [
        { id: "uc_fp", name: "Dumbbell Floor / Bench Press", reps: "3 × 12", target: "Chest & Triceps", anim: "push", swaps: ["Push-Ups", "Dumbbell Fly"] },
        { id: "uc_op", name: "Seated Arnold / Shoulder Press", reps: "3 × 10", target: "Shoulders", anim: "push", swaps: ["Lateral Raises", "Pike Push-Up"] },
        { id: "uc_rw", name: "Single-Arm Dumbbell Row", reps: "3 × 12/side", target: "Lats & Biceps", anim: "row", swaps: ["Two-Arm Bent Row", "Band Row"] },
        { id: "uc_cr", name: "Hammer Curls + Core Brace", reps: "3 × 12", target: "Arms & Posture", anim: "row", swaps: ["Bicep Curls", "Tricep Kickback"] }
      ],
      gym: [
        { id: "uc_ip", name: "Incline Dumbbell / Machine Press", reps: "3 × 10", target: "Upper Chest", anim: "push", swaps: ["Chest Press", "Push-Ups"] },
        { id: "uc_sr", name: "Seated Cable Row", reps: "3 × 12", target: "Mid-Back & Posture", anim: "row", swaps: ["Lat Pulldown", "Dumbbell Row"] },
        { id: "uc_lr", name: "Cable / Dumbbell Lateral Raise", reps: "3 × 15", target: "Shoulders", anim: "push", swaps: ["Machine Shoulder Press", "Front Raise"] },
        { id: "uc_cc", name: "Cable Pallof Press", reps: "3 × 12/side", target: "Anti-Rotation Core", anim: "walk", swaps: ["Cable Crunch", "Plank"] }
      ],
      cardio: [
        { id: "uc_bx", name: "Shadow Boxing Intervals", reps: "4 × 2 min", target: "Arms & Cardio", anim: "push", swaps: ["Fast Arm Punches", "Battle Rope"] },
        { id: "uc_br", name: "Bear Crawl / Plank Shoulder Tap", reps: "3 × 30s", target: "Core & Shoulders", anim: "walk", swaps: ["Incline Plank", "Bird Dog"] }
      ]
    },
    senior: [
      { id: "sr_wa", name: "Wall Angels", reps: "3 × 10", target: "Shoulder Mobility & Posture", anim: "row", swaps: ["Seated Arm Raise", "Shoulder Rolls"] },
      { id: "sr_cp", name: "Countertop Push-Ups", reps: "3 × 10", target: "Chest & Arms", anim: "push", swaps: ["Wall Push-Up", "Light Bottle Press"] },
      { id: "sr_bd", name: "Supported Bird-Dog", reps: "3 × 8/side", target: "Spine & Core", anim: "walk", swaps: ["Seated Knee Lift", "Pelvic Tilt"] }
    ]
  },
  lower_glutes: {
    label: "Lower Body & Glutes",
    youth: {
      mat: [
        { id: "lg_gb", name: "Glute Bridge Hold + Pulses", reps: "3 × 15", target: "Glutes & Hamstrings", anim: "squat", swaps: ["Single-Leg Glute Bridge", "Clamshells"] },
        { id: "lg_rl", name: "Reverse Lunges", reps: "3 × 10/leg", target: "Quads & Balance", anim: "squat", swaps: ["Split Squat", "Step-Ups"] },
        { id: "lg_sm", name: "Sumo Pulse Squats", reps: "3 × 15", target: "Inner Thighs & Glutes", anim: "squat", swaps: ["Bodyweight Squat", "Wall Sit"] },
        { id: "lg_cr", name: "Standing Calf Raises", reps: "3 × 20", target: "Calves & Ankle Stability", anim: "walk", swaps: ["Single-Leg Calf Raise", "Ankle Hops"] }
      ],
      dumbbells: [
        { id: "lg_rd", name: "Dumbbell Romanian Deadlift", reps: "3 × 12", target: "Hamstrings & Glutes", anim: "squat", swaps: ["Glute Bridge", "Good Mornings"] },
        { id: "lg_gs", name: "Dumbbell Goblet Squat", reps: "3 × 12", target: "Quads & Core", anim: "squat", swaps: ["Sumo Squat", "Chair Squat"] },
        { id: "lg_lg", name: "Dumbbell Reverse Lunges", reps: "3 × 10/leg", target: "Glutes & Legs", anim: "squat", swaps: ["Step-Ups", "Split Squat"] },
        { id: "lg_cr", name: "Weighted Calf Raises", reps: "3 × 18", target: "Calves", anim: "walk", swaps: ["Bodyweight Calf Raise", "Tibialis Raise"] }
      ],
      gym: [
        { id: "lg_sq", name: "Goblet / Barbell Squat", reps: "3 × 10", target: "Quads & Glutes", anim: "squat", swaps: ["Leg Press", "Hack Squat"] },
        { id: "lg_ht", name: "Hip Thrust / Glute Machine", reps: "3 × 12", target: "Glutes", anim: "squat", swaps: ["Romanian Deadlift", "Cable Kickback"] },
        { id: "lg_lc", name: "Seated Leg Curl", reps: "3 × 12", target: "Hamstrings", anim: "row", swaps: ["Dumbbell RDL", "Stability Ball Curl"] },
        { id: "lg_sw", name: "Incline Walk Cooldown", reps: "10 min", target: "Recovery & Burn", anim: "walk", swaps: ["Stationary Bike 10m", "Calf Stretch"] }
      ],
      cardio: [
        { id: "lg_st", name: "Incline Walk / Stair Climb", reps: "18 min", target: "Glutes & Endurance", anim: "walk", swaps: ["Brisk Hill Walk", "Cycling"] },
        { id: "lg_su", name: "Alternating Step-Ups", reps: "3 × 12/leg", target: "Legs & Heart Rate", anim: "squat", swaps: ["Reverse Lunges", "Marching"] }
      ]
    },
    senior: [
      { id: "sr_cs", name: "Slow Chair Sit-to-Stand", reps: "3 × 10", target: "Thighs & Knee Support", anim: "squat", swaps: ["Supported Half-Squat", "Seated Quad Lift"] },
      { id: "sr_sl", name: "Standing Side Leg Raises", reps: "3 × 12/side", target: "Hip Stability", anim: "walk", swaps: ["Seated Hip Abduction", "Clamshells"] },
      { id: "sr_hr", name: "Supported Heel Raises", reps: "3 × 15", target: "Calves & Balance", anim: "walk", swaps: ["Ankle Pumps", "Tandem Stand"] }
    ]
  },
  cardio_hiit: {
    label: "Cardio & Conditioning",
    youth: {
      mat: [
        { id: "ch_hk", name: "High-Knee March / Run", reps: "4 × 40s", target: "Cardio & Lower Core", anim: "walk", swaps: ["Fast Step-Touch", "Jumping Jacks"] },
        { id: "ch_sp", name: "Squat to Calf Raise", reps: "3 × 15", target: "Legs & Power", anim: "squat", swaps: ["Tempo Squats", "Step-Ups"] },
        { id: "ch_mc", name: "Mountain Climbers", reps: "4 × 30s", target: "Metabolic Burn", anim: "walk", swaps: ["Standing Cross Crunch", "Plank"] }
      ],
      dumbbells: [
        { id: "ch_sw", name: "Dumbbell Swing / Hinge", reps: "4 × 15", target: "Posterior Chain & Cardio", anim: "squat", swaps: ["Dumbbell RDL", "Glute Bridge"] },
        { id: "ch_th", name: "Light Dumbbell Thrusters", reps: "3 × 12", target: "Full Body Conditioning", anim: "push", swaps: ["Squat + Curl", "Overhead Press"] },
        { id: "ch_fm", name: "Farmer's Brisk Walk", reps: "3 × 45s", target: "Core, Grip & Stamina", anim: "walk", swaps: ["Suitcase March", "Plank"] }
      ],
      gym: [
        { id: "ch_rw", name: "Rowing Machine Intervals", reps: "5 × 2 min", target: "Full-Body Cardio", anim: "row", swaps: ["Assault Bike", "Elliptical"] },
        { id: "ch_in", name: "10% Incline Treadmill Walk", reps: "15 min", target: "Steady Fat Burn", anim: "walk", swaps: ["Stairmaster 10m", "Zone-2 Bike"] }
      ],
      cardio: [
        { id: "ch_run", name: "30:30 Brisk / Easy Intervals", reps: "20 min", target: "VO2 & Fat Loss", anim: "walk", swaps: ["Zone-2 Brisk Walk", "Cycling"] },
        { id: "ch_str", name: "Dynamic Cool-Down Walk", reps: "5 min", target: "Heart Rate Recovery", anim: "walk", swaps: ["Calf & Hamstring Stretch", "Deep Breathing"] }
      ]
    },
    senior: [
      { id: "sr_wk1", name: "Zone-2 Comfortable Brisk Walk", reps: "18 min", target: "Heart & Longevity", anim: "walk", swaps: ["Indoor Hallway Walk", "Stationary Bike"] },
      { id: "sr_ms", name: "Seated March + Arm Swings", reps: "3 × 45s", target: "Circulation & Coordination", anim: "row", swaps: ["Standing Step-Touch", "Shoulder Rolls"] }
    ]
  },
  mobility: {
    label: "Mobility & Recovery",
    youth: {
      mat: [
        { id: "mb_wg", name: "World's Greatest Stretch", reps: "2 × 6/side", target: "Hips, Spine & Hamstrings", anim: "walk", swaps: ["Low Lunge Twist", "Cat-Cow"] },
        { id: "mb_cc", name: "Cat-Cow + Thoracic Openers", reps: "3 × 10", target: "Upper Back & Neck", anim: "row", swaps: ["Wall Angels", "Child's Pose"] },
        { id: "mb_90", name: "90/90 Hip Switches", reps: "3 × 10", target: "Hip Mobility", anim: "squat", swaps: ["Butterfly Stretch", "Glute Bridge"] },
        { id: "mb_bd", name: "Slow Bird-Dog", reps: "3 × 8/side", target: "Core Stability & Posture", anim: "walk", swaps: ["Dead Bug", "Cobra Stretch"] }
      ],
      dumbbells: [
        { id: "mb_wg", name: "World's Greatest Stretch", reps: "2 × 6/side", target: "Hips & Thoracic Spine", anim: "walk", swaps: ["Cat-Cow", "Child's Pose"] },
        { id: "mb_ha", name: "Light Dumbbell Halo", reps: "3 × 8/dir", target: "Shoulder Mobility", anim: "row", swaps: ["Arm Circles", "Wall Angels"] },
        { id: "mb_gb", name: "Deep Goblet Squat Hold", reps: "3 × 25s", target: "Ankles & Hips", anim: "squat", swaps: ["Supported Squat Hold", "Glute Bridge"] }
      ],
      gym: [
        { id: "mb_fm", name: "Foam Roll Upper Back & Quads", reps: "5 min", target: "Tissue Recovery", anim: "row", swaps: ["Cat-Cow", "Child's Pose"] },
        { id: "mb_fp", name: "Light Cable Face Pulls", reps: "3 × 15", target: "Posture & Rear Delts", anim: "row", swaps: ["Band Pull-Aparts", "Wall Angels"] },
        { id: "mb_wk", name: "Easy Recovery Walk", reps: "15 min", target: "Active Recovery", anim: "walk", swaps: ["Light Bike Spin", "Hip Stretches"] }
      ],
      cardio: [
        { id: "mb_wk", name: "Relaxed Outdoor / Park Walk", reps: "20 min", target: "Cortisol & Recovery", anim: "walk", swaps: ["Indoor Stroll", "Breathing Walk"] },
        { id: "mb_st", name: "Hip Flexor & Calf Stretch", reps: "3 × 30s", target: "Lower Body Relief", anim: "squat", swaps: ["Seated Forward Fold", "Ankle Circles"] }
      ]
    },
    senior: [
      { id: "sr_cc", name: "Seated / Mat Cat-Cow", reps: "3 × 8", target: "Gentle Spine Mobility", anim: "row", swaps: ["Seated Twist", "Neck Rolls"] },
      { id: "sr_an", name: "Ankle Circles & Calf Stretch", reps: "3 × 10/side", target: "Balance & Walking Ease", anim: "walk", swaps: ["Heel-Toe Rocks", "Seated March"] },
      { id: "sr_wa", name: "Wall Posture Hold", reps: "3 × 25s", target: "Upright Spine & Shoulders", anim: "push", swaps: ["Shoulder Blade Squeeze", "Deep Breathing"] }
    ]
  }
};

const WEEKDAY_SPLIT_KEYS = ["upper_core", "cardio_hiit", "lower_glutes", "mobility", "full_burn", "cardio_hiit", "mobility"];

function getDailyExercises(p, effectiveTier, mp) {
  const dayIdx = typeof mp.selectedDayIdx === "number" ? mp.selectedDayIdx : new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;
  const splitKey = mp.todayFocus && mp.todayFocus !== "auto" ? mp.todayFocus : WEEKDAY_SPLIT_KEYS[dayIdx] || "full_burn";
  const split = TRAINER_DAILY_SPLITS[splitKey] || TRAINER_DAILY_SPLITS.full_burn;
  const baseList = effectiveTier === "senior" ? split.senior : split.youth[p.equipment] || split.youth.mat;
  const mins = mp.trainerAutoTime ? (effectiveTier === "senior" ? 25 : 40) : Number(mp.minsPerDay || 30);

  // Scale exercise count & volume to match full session duration
  let list = [...baseList];
  if (mins >= 45) {
    const extraPool = (effectiveTier === "senior" ? TRAINER_DAILY_SPLITS.mobility.senior : TRAINER_DAILY_SPLITS.mobility.youth[p.equipment] || TRAINER_DAILY_SPLITS.mobility.youth.mat) || [];
    extraPool.forEach((ex) => {
      if (list.length < (mins >= 60 ? 6 : 5) && !list.some((x) => x.id === ex.id)) list.push(ex);
    });
  } else if (mins <= 20) {
    list = list.slice(0, 3);
  }
  return { splitKey, splitLabel: split.label, dayIdx, mins, list };
}

function getAnimatedCharacterSvg(animType, gender = "male") {
  const isFemale = gender === "female";
  const animCls =
    animType === "squat"
      ? "ex-anim-squat"
      : animType === "push"
      ? "ex-anim-push"
      : animType === "row"
      ? "ex-anim-row"
      : "ex-anim-walk";
  const outfit = isFemale ? "var(--terracotta)" : "var(--matcha)";
  const skin = "#e0b394";
  const hair = "#1e293b";

  if (animType === "push") {
    return `
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <line x1="12" y1="102" x2="108" y2="102" stroke="var(--card-border)" stroke-width="3" stroke-linecap="round"/>
      <g class="${animCls}">
        <!-- Floor Push-Up Character -->
        <circle cx="90" cy="64" r="9" fill="${skin}"/>
        ${isFemale ? `<path d="M84 56c5-5 13-2 14 5l4 4" stroke="${hair}" stroke-width="4" fill="none" stroke-linecap="round"/>` : `<path d="M83 59c3-4 11-4 14 0" stroke="${hair}" stroke-width="4" fill="none" stroke-linecap="round"/>`}
        <path d="M32 82 L82 68" stroke="${outfit}" stroke-width="${isFemale ? 9 : 11}" stroke-linecap="round"/>
        <path d="M32 82 L16 98" stroke="#334155" stroke-width="7" stroke-linecap="round"/>
        <path d="M78 70 L78 100" stroke="${skin}" stroke-width="6" stroke-linecap="round"/>
      </g>
    </svg>`;
  }

  return `
  <svg viewBox="0 0 120 120" aria-hidden="true">
    <ellipse cx="60" cy="108" rx="34" ry="5" fill="var(--card-border)"/>
    <g class="${animCls}">
      <!-- Head & Hair -->
      <circle cx="60" cy="24" r="10" fill="${skin}"/>
      ${
        isFemale
          ? `<path d="M51 20c3-7 15-7 18 0" stroke="${hair}" stroke-width="4" fill="none" stroke-linecap="round"/>
             <path d="M70 22c6 2 8 10 5 16" stroke="${hair}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`
          : `<path d="M51 19c4-5 14-5 18 0" stroke="${hair}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`
      }
      <!-- Torso -->
      <path d="${isFemale ? "M52 36 L68 36 L65 66 L55 66 Z" : "M48 36 L72 36 L68 67 L52 67 Z"}" fill="${outfit}" rx="4"/>
      <!-- Arms -->
      <path d="M50 40 L36 58 M70 40 L84 58" stroke="${skin}" stroke-width="5.5" stroke-linecap="round"/>
      ${animType === "row" ? `<rect x="30" y="56" width="12" height="5" rx="2" fill="#334155"/><rect x="78" y="56" width="12" height="5" rx="2" fill="#334155"/>` : ""}
      <!-- Legs -->
      <path d="M55 67 L46 102 M65 67 L74 102" stroke="#334155" stroke-width="7" stroke-linecap="round"/>
    </g>
  </svg>`;
}

function renderMove() {
  const p = getProfile();
  ensureProfileDefaults(p);
  const realTier = getAgeTier(p.age);
  const effectiveTier = state.parentPreview ? "senior" : realTier;
  const catalog = WORKOUT_CATALOG[effectiveTier];
  const mp = p.movePlan;
  const daily = getDailyExercises(p, effectiveTier, mp);
  const rawExercises = daily.list;
  const exercises = mp.catchUpMode === "quick_10" ? rawExercises.slice(0, 3) : rawExercises;
  const doneMap = state.completedExercises[`${p.id}_${getTodayKey()}`] || {};
  const doneCount = exercises.filter((ex) => doneMap[ex.id]).length;
  const planSummary = computeMovePlanSummary(p);
  const weekSchedule = Array.isArray(mp.weekSchedule) ? mp.weekSchedule : buildWeekSchedule(mp.daysPerWeek);

  return `
    <div class="view-enter stack-12">
      <div class="display-row">
        <div>
          <h2 class="display-title">${t(state.lang, "move_title")}</h2>
        </div>
      </div>

      <!-- Parent 50+ Explorer Toggle (Specifically lets youth check Mom/Dad routines!) -->
      ${
        realTier !== "senior"
          ? `
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="pill-btn ${state.parentPreview ? "is-terracotta" : "is-soft"}" id="toggle-parent-preview-btn" type="button" style="width:100%;">
            ${state.parentPreview ? t(state.lang, "back_my_plan_btn") : t(state.lang, "explore_parents_btn")}
          </button>
        </div>`
          : ""
      }

      <!-- Personalized Weight-Loss & Workout Plan Card -->
      ${
        !state.parentPreview
          ? `
        <section class="bento-card" style="background:linear-gradient(145deg, var(--card-bg) 0%, var(--matcha-soft) 100%);">
          <div class="card-head">
            <span class="micro-badge is-lime">${mp.surveyDone ? "Personal Plan" : "Personalized Plan"}</span>
            <span style="font-size:0.74rem; font-weight:700; color:var(--matcha);">${escapeHtml(String(p.weightKg))} kg → ${escapeHtml(String(p.targetWeightKg))} kg</span>
          </div>
          ${
            !mp.surveyDone
              ? `
            <strong style="display:block; font-size:0.96rem; margin-bottom:10px;">Personal Weight-Loss &amp; Workout Plan</strong>
            <button class="pill-btn is-primary" id="open-move-survey-btn" type="button" style="width:100%;">
              Build My Plan
            </button>`
              : `
            <div style="display:flex; justify-content:space-between; align-items:baseline; gap:8px; margin-bottom:6px;">
              <strong style="font-size:0.95rem;">${escapeHtml((mp.goals && mp.goals.length ? mp.goals.join(" · ") : planSummary.goalLabel))} · ~${planSummary.weeksToGoal} Weeks</strong>
              <span style="font-size:0.72rem; font-weight:700; color:var(--ink-muted);">~${planSummary.dailyBurnEst} kcal/session</span>
            </div>
            <div style="font-size:0.75rem; color:var(--ink-muted); margin-bottom:10px; line-height:1.4;">
              Focus: <strong>${escapeHtml((mp.focusAreas || []).join(", "))}</strong> · ${mp.daysPerWeek}d/wk · ${mp.minsPerDay} min
              ${mp.jointCare && mp.jointCare !== "none" ? ` · <span style="color:var(--matcha); font-weight:700;">${mp.jointCare === "knee_safe" ? "🦵 Knee-Safe" : "🧘 Back-Safe"}</span>` : ""}
            </div>

            <!-- Interactive 7-Day Week Strip -->
            <div style="display:grid; grid-template-columns:repeat(7, 1fr); gap:4px; margin-bottom:10px;">
              ${weekSchedule
                .map((d, idx) => {
                  const st = d.status;
                  const bg =
                    st === "done"
                      ? "background:var(--matcha); color:#fff; border-color:var(--matcha);"
                      : st === "today"
                      ? "background:var(--surface); color:var(--matcha); border:2px solid var(--matcha);"
                      : st === "missed"
                      ? "background:#fbeae5; color:#b84a2d; border-color:#e8b7a8;"
                      : "background:var(--oat-soft); color:var(--ink-muted); border-color:transparent;";
                  const mark = st === "done" ? "✓" : st === "today" ? "•" : st === "missed" ? "✕" : st === "rest" ? "–" : "○";
                  return `
                  <button type="button" data-week-day-idx="${idx}" title="Tap to toggle Done / Missed" style="padding:6px 2px; border-radius:10px; border:1px solid var(--border); font-family:inherit; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:2px; ${bg}">
                    <span style="font-size:0.62rem; font-weight:700;">${escapeHtml(d.day)}</span>
                    <span style="font-size:0.78rem; font-weight:800;">${mark}</span>
                  </button>`;
                })
                .join("")}
            </div>

            ${
              mp.lastAdjustedNote
                ? `
              <div style="background:var(--surface); border-radius:12px; padding:8px 10px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; gap:8px; border:1px solid var(--border);">
                <span style="font-size:0.73rem; color:var(--ink); line-height:1.35;">${escapeHtml(mp.lastAdjustedNote)}</span>
                <button type="button" id="reset-catchup-btn" class="pill-btn is-soft" style="padding:4px 8px; font-size:0.68rem; flex-shrink:0;">Reset</button>
              </div>`
                : ""
            }

            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="pill-btn is-soft" id="open-move-survey-btn" type="button" style="flex:1;">Edit Plan</button>
              <button class="pill-btn is-terracotta" id="open-missed-plan-btn" type="button" style="flex:1.4;">Missed a Day? Adjust</button>
            </div>`
          }
        </section>`
          : ""
      }

      <!-- Plan Header Card -->
      <section class="bento-card" style="${effectiveTier === "senior" ? "background:var(--matcha-soft); border-color:transparent;" : ""}">
        <div class="card-head">
          <span class="micro-badge">${escapeHtml(daily.splitLabel)} · ${daily.mins} min</span>
          <span class="micro-badge is-lime">${mp.catchUpMode === "quick_10" ? "10-Min Catch-Up · " : mp.catchUpMode === "recovery" ? "Recovery · " : ""}${doneCount}/${exercises.length} Done</span>
        </div>

        <!-- Preferred Workout Focus Today -->
        <div class="card-kicker" style="margin-bottom:6px;">Today's Preferred Focus</div>
        <div class="filter-scroll" style="padding-bottom:8px; margin-bottom:8px; border-bottom:1px solid var(--card-border);">
          ${[
            ["auto", "Daily Smart Split"],
            ["full_burn", "Full Body Burn"],
            ["upper_core", "Upper & Core"],
            ["lower_glutes", "Lower & Glutes"],
            ["cardio_hiit", "Cardio & Stamina"],
            ["mobility", "Mobility & Recovery"]
          ]
            .map(
              ([fk, fl]) => `
            <button class="filter-pill ${(mp.todayFocus || "auto") === fk ? "is-active" : ""}" data-move-focus="${fk}" type="button">${fl}</button>`
            )
            .join("")}
        </div>

        <!-- Equipment Filter Pills -->
        <div class="card-kicker" style="margin-bottom:8px;">Training Mode</div>
        <div class="filter-scroll" style="padding-bottom:2px;">
          ${[
            ["mat", "Home Studio"],
            ["cardio", "Cardio"],
            ["dumbbells", "Dumbbells"],
            ["gym", "Full Gym"]
          ]
            .map(
              ([eq, label]) => `
            <button class="filter-pill ${p.equipment === eq ? "is-active" : ""}" data-equip-pick="${eq}" type="button">${label}</button>`
            )
            .join("")}
        </div>
      </section>

      <!-- Exercise Cards (Equinox+ Editorial List) -->
      <div class="bento-card" style="padding:8px 18px;">
        ${exercises
          .map((ex, exIdx) => {
            const activeName = state.swappedExercises[`${p.id}_${ex.id}`] || ex.name;
            const repsDisplay = mp.catchUpMode === "quick_10" ? "2 quick sets" : mp.catchUpMode === "recovery" ? "1–2 easy sets" : ex.reps;
            const isDone = Boolean(doneMap[ex.id]);
            const numLabel = String(exIdx + 1).padStart(2, "0");
            const borderTop = exIdx > 0 ? "border-top:1px solid var(--card-border);" : "";
            const trainerGender = p.gender === "female" ? "female" : "male";
            const exMode = resolveExerciseMode(ex.anim, activeName);
            const thumbMedia =
              exMode === "squat"
                ? `<video class="move-thumb-vid" src="./assets/workouts/${trainerGender}/studio.mp4" autoplay loop muted playsinline preload="metadata"></video>`
                : `<div class="exercise-anim-box" style="width:52px; height:52px; border-radius:14px; background:#ebe8e0; color:#2b2e2d;" aria-hidden="true">${getExerciseSvg(ex.anim)}</div>`;
            return `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; padding:14px 4px; ${borderTop}">
              <button type="button" data-open-ex-guide="${escapeHtml(ex.id)}" style="display:flex; align-items:center; gap:10px; min-width:0; flex:1; text-align:left;">
                <span class="move-index-num">${numLabel}</span>
                ${thumbMedia}
                <div style="min-width:0;">
                  <strong style="display:block; font-size:0.94rem; font-weight:600; ${isDone ? "text-decoration:line-through; opacity:0.6;" : ""}">${escapeHtml(activeName)}</strong>
                  <span style="display:block; font-size:0.73rem; color:var(--ink-muted); margin-top:2px;">${escapeHtml(repsDisplay)} · ${escapeHtml(ex.target)} · <span style="color:var(--matcha); font-weight:600;">Studio Guide ▶</span></span>
                </div>
              </button>
              <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
                <button data-swap-ex="${escapeHtml(ex.id)}" type="button" style="font-size:0.7rem; font-weight:600; color:var(--ink-muted); padding:4px 6px;">Swap</button>
                <button data-toggle-ex="${escapeHtml(ex.id)}" type="button" aria-label="Toggle done" style="width:30px; height:30px; border-radius:50%; display:grid; place-items:center; font-size:0.8rem; font-weight:700; ${
                  isDone
                    ? "background:var(--matcha); color:#fff; border:1px solid var(--matcha);"
                    : "background:transparent; color:var(--ink-muted); border:1.5px solid var(--card-border);"
                }">${isDone ? "✓" : ""}</button>
              </div>
            </div>`;
          })
          .join("")}
      </div>

      ${
        state.parentPreview
          ? `<button class="pill-btn is-primary" id="share-parent-plan-btn" type="button" style="width:100%;">
               💬 Share This 50+ Safe Plan to Family Circle
             </button>`
          : ""
      }
    </div>
  `;
}

let peopleSearchQuery = "";

function renderCreatorStripHtml() {
  const q = peopleSearchQuery.trim().toLowerCase();
  const list = COMMUNITY_PEOPLE.filter((person) => {
    if (!q) return true;
    return (
      person.name.toLowerCase().includes(q) ||
      person.handle.toLowerCase().includes(q) ||
      person.city.toLowerCase().includes(q) ||
      person.ageTag.toLowerCase().includes(q)
    );
  });
  if (list.length === 0) {
    return `<div style="font-size:0.78rem; color:var(--ink-muted); padding:8px 4px;">No one matched "${escapeHtml(peopleSearchQuery)}" — try another name or city!</div>`;
  }
  return list
    .map((person) => {
      const isFollowing = state.followingIds.includes(person.id);
      return `
      <div class="creator-card">
        <span class="profile-avatar" style="width:40px; height:40px;">${renderAvatar(person.id, person.avatar)}</span>
        <strong style="font-size:0.8rem; line-height:1.15;">${escapeHtml(person.name.split(" ")[0])}</strong>
        <span style="font-size:0.68rem; color:var(--ink-muted);">${escapeHtml(person.handle)} · ${escapeHtml(person.city)}</span>
        <button class="pill-btn ${isFollowing ? "is-soft" : "is-primary"}" data-follow-id="${escapeHtml(person.id)}" type="button" style="width:100%; padding:5px 8px; font-size:0.72rem; margin-top:2px;">
          ${isFollowing ? "Following ✓" : "+ Follow"}
        </button>
      </div>`;
    })
    .join("");
}

// =====================================================================
// VIEW 5: CIRCLES (Insta/Snap Feed + Follow + Stories + WhatsApp Groups)
// =====================================================================
function renderCircles() {
  const p = getProfile();
  const circle = state.circles.find((c) => c.id === state.activeCircleId) || state.circles[0];
  const visiblePosts = state.feedPosts.filter((post) => {
    if (state.feedFilter === "following") {
      return state.followingIds.includes(post.authorId) || post.authorName.startsWith(p.name.split(" ")[0]);
    }
    return true;
  });

  return `
    <div class="view-enter stack-12">
      <div class="display-row">
        <div>
          <h2 class="display-title">${t(state.lang, "circles_title")}</h2>
        </div>
        <button class="pill-btn is-primary" id="open-social-composer-btn" type="button">+ Post</button>
      </div>

      <!-- Daily Stories Strip -->
      <div class="story-strip" aria-label="Daily snaps and stories">
        <button class="story-item" id="add-story-snap-btn" type="button">
          <span class="story-ring is-add">
            <span class="story-inner">+</span>
          </span>
          <span class="story-name">Your Story</span>
        </button>
        ${state.stories
          .map(
            (st) => `
          <button class="story-item" data-view-story="${escapeHtml(st.id)}" type="button">
            <span class="story-ring">
              <span class="story-inner">${renderAvatar(st.authorId, st.avatar)}</span>
            </span>
            <span class="story-name">${escapeHtml(st.authorName)}</span>
          </button>`
          )
          .join("")}
      </div>

      <!-- Active Accountability Pods -->
      <div class="bento-card" style="padding:14px 16px;">
        <div class="card-head" style="margin-bottom:8px;">
          <span class="card-kicker">Active Pods</span>
          <span class="micro-badge is-lime">Live Streaks</span>
        </div>
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px;">
          <div style="padding:8px 10px; border-radius:12px; background:var(--card-soft);">
            <strong style="display:block; font-size:0.76rem;">Protein 7D</strong>
            <span style="font-size:0.66rem; color:var(--ink-muted);">142 active</span>
          </div>
          <div style="padding:8px 10px; border-radius:12px; background:var(--card-soft);">
            <strong style="display:block; font-size:0.76rem;">10k Steps</strong>
            <span style="font-size:0.66rem; color:var(--ink-muted);">89 active</span>
          </div>
          <div style="padding:8px 10px; border-radius:12px; background:var(--card-soft);">
            <strong style="display:block; font-size:0.76rem;">50+ Mobility</strong>
            <span style="font-size:0.66rem; color:var(--ink-muted);">64 active</span>
          </div>
        </div>
      </div>

      <!-- Segmented Mode Switch: Feed vs Chat Pods -->
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; padding:4px; border-radius:999px; background:var(--card-bg); border:1px solid var(--card-border);">
        <button type="button" data-circles-sub="feed" style="padding:8px 12px; border-radius:999px; font-size:0.76rem; font-weight:700; ${
          state.circlesSubTab === "feed" ? "background:var(--matcha); color:#fff;" : "color:var(--ink-muted);"
        }">Feed</button>
        <button type="button" data-circles-sub="groups" style="padding:8px 12px; border-radius:999px; font-size:0.76rem; font-weight:700; ${
          state.circlesSubTab === "groups" ? "background:var(--matcha); color:#fff;" : "color:var(--ink-muted);"
        }">Chat Pods (${state.circles.length})</button>
      </div>

      ${
        state.circlesSubTab === "feed"
          ? `
        <!-- Discover Members -->
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span class="card-kicker" style="margin:0;">Discover Members</span>
            <div style="display:flex; gap:6px;">
              <button class="filter-pill ${state.feedFilter === "all" ? "is-active" : ""}" data-feed-filter="all" type="button" style="padding:4px 10px; font-size:0.68rem;">Explore</button>
              <button class="filter-pill ${state.feedFilter === "following" ? "is-active" : ""}" data-feed-filter="following" type="button" style="padding:4px 10px; font-size:0.68rem;">Following (${state.followingIds.length})</button>
            </div>
          </div>

          <input
            type="search"
            id="people-search-input"
            class="text-input"
            placeholder="Search members, @handles, or cities..."
            value="${escapeHtml(peopleSearchQuery)}"
            style="margin-bottom:10px; padding:9px 14px; font-size:0.78rem; border-radius:999px;"
          />

          <div class="creator-strip" id="creator-strip-box">
            ${renderCreatorStripHtml()}
          </div>
        </div>

        <!-- Insta-Style Photo Posts -->
        <div class="stack-12">
          ${
            visiblePosts.length === 0
              ? `<div class="bento-card"><p class="sub-copy">Follow members above or tap "+ Post" to share your first daily update.</p></div>`
              : visiblePosts
                  .map((post) => {
                    const isFollowing = state.followingIds.includes(post.authorId);
                    return `
                    <article class="ig-post-card">
                      <div class="ig-post-head">
                        <div style="display:flex; align-items:center; gap:9px;">
                          <span class="profile-avatar" style="width:34px; height:34px; font-size:0.86rem;">${renderAvatar(post.authorId, post.avatar)}</span>
                          <div>
                            <strong style="display:block; font-size:0.84rem;">${escapeHtml(post.authorName)}</strong>
                            <span style="font-size:0.69rem; color:var(--ink-muted);">${escapeHtml(post.handle)} · ${escapeHtml(post.time)}</span>
                          </div>
                        </div>
                        <div style="display:flex; align-items:center; gap:6px;">
                          ${post.badge ? `<span class="micro-badge">${escapeHtml(post.badge)}</span>` : ""}
                          ${
                            post.authorId !== p.id
                              ? `<button class="pill-btn is-soft" data-follow-id="${escapeHtml(post.authorId)}" type="button" style="padding:4px 9px; font-size:0.7rem;">${isFollowing ? "Following" : "Follow"}</button>`
                              : ""
                          }
                        </div>
                      </div>

                      <div class="ig-media-box">
                        ${
                          post.imageUrl
                            ? `<img src="${post.imageUrl}" alt="${escapeHtml(post.authorName)}'s daily post" />`
                            : `<div class="ig-snap-card" style="background:${post.bg}; color:#1b1917;">
                                 <span style="font-size:3rem;">${post.emoji || "✨"}</span>
                                 <strong style="font-size:0.95rem;">${escapeHtml(post.badge || "Daily Check-In")}</strong>
                               </div>`
                        }
                      </div>

                      <div class="ig-post-foot">
                        <div class="ig-actions">
                          <div class="ig-action-group">
                            <button class="ig-icon-btn ${post.liked ? "is-liked" : ""}" data-like-feed="${escapeHtml(post.id)}" type="button">
                              ${post.liked ? "❤️" : "🤍"} ${post.likes}
                            </button>
                            <span class="ig-icon-btn">💬 ${post.comments.length}</span>
                            <button class="ig-icon-btn" data-share-post="${escapeHtml(post.id)}" type="button" title="Send to friend or pod">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                            </button>
                          </div>
                          <button class="ig-icon-btn" data-save-feed="${escapeHtml(post.id)}" type="button">
                            ${post.saved ? "🔖 Saved" : "🔖 Save"}
                          </button>
                        </div>

                        <p style="margin:0 0 8px; font-size:0.82rem; line-height:1.42;">
                          <strong>${escapeHtml(post.authorName)}</strong> ${escapeHtml(post.caption)}
                        </p>

                        ${
                          post.comments.length > 0
                            ? `<div style="display:flex; flex-direction:column; gap:4px; margin-bottom:8px; padding-left:8px; border-left:2px solid var(--card-soft);">
                                 ${post.comments
                                   .slice(-2)
                                   .map((cm) => `<div style="font-size:0.75rem; color:var(--ink-muted);"><strong>${escapeHtml(cm.author)}:</strong> ${escapeHtml(cm.text)}</div>`)
                                   .join("")}
                               </div>`
                            : ""
                        }

                        <form class="composer-bar" data-comment-form="${escapeHtml(post.id)}" style="padding:5px 8px; margin-top:4px;">
                          <input type="text" class="composer-input" placeholder="Add a comment..." style="font-size:0.78rem;" />
                          <button class="pill-btn is-soft" type="submit" style="padding:4px 10px; font-size:0.72rem;">Post</button>
                        </form>
                      </div>
                    </article>`;
                  })
                  .join("")
          }
        </div>`
          : `
        <!-- Pods & Chat Lounge -->
        ${
          !state.openedGroupId
            ? `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <span class="card-kicker" style="margin:0;">Your Pods (${state.circles.length})</span>
            <button class="pill-btn is-soft" id="open-create-group-btn" type="button">+ New Pod</button>
          </div>

          <div class="bento-card" style="padding:6px 16px;">
            ${state.circles
              .map((c, idx) => {
                const last = c.posts[c.posts.length - 1];
                return `
                <button data-open-group="${escapeHtml(c.id)}" type="button" style="text-align:left; width:100%; display:flex; align-items:center; gap:12px; padding:12px 0; ${idx > 0 ? "border-top:1px solid var(--card-border);" : ""}">
                  <span class="profile-avatar" style="width:40px; height:40px; font-size:0.9rem;">${escapeHtml(c.name.charAt(0))}</span>
                  <div style="flex:1; min-width:0;">
                    <div style="display:flex; justify-content:space-between; gap:6px; align-items:center;">
                      <strong style="font-size:0.88rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(c.name)}</strong>
                      <span style="font-size:0.65rem; color:var(--ink-muted);">${escapeHtml(last?.time || "")}</span>
                    </div>
                    <span style="display:block; font-size:0.73rem; color:var(--ink-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">
                      ${last ? `${escapeHtml(last.author.split(" ")[0])}: ${escapeHtml(last.text)}` : escapeHtml(c.desc)}
                    </span>
                  </div>
                  <span style="font-size:0.82rem; color:var(--ink-muted);">→</span>
                </button>`;
              })
              .join("")}
          </div>

          <div style="margin-top:4px;">
            <div class="card-kicker" style="margin-bottom:8px;">Discover Pods</div>
            <div class="stack-12" style="gap:10px;">
              ${(state.communities || [])
                .map((comm) => {
                  const joined = state.circles.some((c) => c.id === comm.id);
                  return `
                  <div class="bento-card" style="padding:14px 16px; display:flex; align-items:center; justify-content:space-between; gap:12px;">
                    <div style="min-width:0;">
                      <strong style="display:block; font-size:0.86rem;">${escapeHtml(comm.name)}</strong>
                      <span style="display:block; font-size:0.72rem; color:var(--ink-muted); margin-top:2px;">${escapeHtml(comm.badge)}</span>
                    </div>
                    <button class="pill-btn ${joined ? "is-soft" : "is-primary"}" data-join-comm="${escapeHtml(comm.id)}" type="button" style="flex-shrink:0;">
                      ${joined ? "Open" : "Join"}
                    </button>
                  </div>`;
                })
                .join("")}
            </div>
          </div>`
            : `
          <!-- Minimalist Pod Chat Room -->
          <div class="wa-room">
            <div class="wa-room-header" style="padding:10px 12px; border-radius:18px; background:var(--card-bg); border:1px solid var(--card-border);">
              <button class="pill-btn is-soft" id="wa-back-btn" type="button" style="padding:6px 10px;">←</button>
              <span class="profile-avatar" style="width:34px; height:34px; font-size:0.85rem;">${escapeHtml(circle.name.charAt(0))}</span>
              <div style="flex:1; min-width:0;">
                <strong style="display:block; font-size:0.88rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(circle.name)}</strong>
                <span style="font-size:0.66rem; color:var(--matcha); font-weight:700;">● Live Pod · ${escapeHtml(circle.badge)}</span>
              </div>
            </div>

            <div class="filter-scroll" style="padding:2px 0;">
              <button class="filter-pill" data-sticker="Finished today's walk." data-chip="Walk Done" type="button">+ Walk Done</button>
              <button class="filter-pill" data-sticker="Completed today's training session." data-chip="Workout Done" type="button">+ Workout Done</button>
              <button class="filter-pill" data-sticker="Logged a clean protein meal." data-chip="Meal Logged" type="button">+ Meal Logged</button>
            </div>

            <div class="circle-chat-stream" style="display:flex; flex-direction:column; gap:10px;">
              ${circle.posts
                .map((post) => {
                  const isMine = post.author.startsWith(p.name.split(" ")[0]);
                  return `
                  <article class="chat-bubble-card ${isMine ? "is-mine" : ""}">
                    <div class="chat-meta">
                      <div class="chat-author">
                        <span class="profile-avatar" style="width:22px; height:22px; font-size:0.68rem;">${renderAvatar(isMine ? p.id : "", post.avatar)}</span>
                        <span>${escapeHtml(post.author.split(" ")[0])}</span>
                      </div>
                      <span style="font-size:0.64rem; color:var(--ink-muted);">${escapeHtml(post.time)}</span>
                    </div>

                    ${post.chip ? `<div style="margin-bottom:5px;"><span class="micro-badge">${escapeHtml(post.chip)}</span></div>` : ""}
                    ${
                      post.imageUrl
                        ? `<button type="button" data-open-lightbox="${escapeHtml(post.imageUrl)}" style="display:block; width:100%; padding:0; margin-bottom:8px; border-radius:14px; overflow:hidden; background:rgba(0,0,0,0.28); border:1px solid var(--card-border);">
                             <img src="${escapeHtml(post.imageUrl)}" alt="Shared pod photo" style="width:100%; max-height:280px; object-fit:contain; display:block;" />
                           </button>`
                        : ""
                    }
                    ${
                      post.voiceNote
                        ? `<div class="voice-note-pill">
                             <button class="pill-btn is-primary" data-play-voice="${escapeHtml(post.id)}" type="button" style="padding:4px 9px;">▶</button>
                             <div class="voice-wave" aria-hidden="true">
                               <span style="height:6px;"></span><span style="height:14px;"></span><span style="height:10px;"></span><span style="height:16px;"></span><span style="height:8px;"></span><span style="height:13px;"></span><span style="height:7px;"></span>
                             </div>
                             <span>${escapeHtml(post.voiceNote.duration || "0:06")}</span>
                           </div>`
                        : ""
                    }
                    <p style="margin:0; font-size:0.82rem; line-height:1.4;">${escapeHtml(post.text)}</p>

                    <div class="reaction-row" style="margin-top:6px;">
                      ${Object.entries(post.reactions)
                        .map(
                          ([rx, cnt]) => `
                        <button class="react-btn" data-react-post="${escapeHtml(post.id)}" data-react-key="${escapeHtml(rx)}" type="button" style="font-size:0.68rem; padding:2px 7px;">
                          ${escapeHtml(rx)} ${cnt}
                        </button>`
                        )
                        .join("")}
                    </div>
                  </article>`;
                })
                .join("")}
            </div>

            <input type="file" id="group-pic-input" accept="image/*" class="hidden" />
            <form class="composer-bar" id="circle-composer-form" style="border-radius:999px; padding:6px 8px; background:var(--card-bg); border:1px solid var(--card-border);">
              <button class="pill-btn is-soft" id="send-group-pic-btn" type="button" title="Attach photo" style="padding:7px 9px;">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
              <button class="pill-btn is-soft mic-btn" id="record-voice-btn" type="button" title="Voice note" style="padding:7px 9px;">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>
              </button>
              <input
                type="text"
                id="circle-msg-input"
                class="composer-input"
                placeholder="Message ${escapeHtml(circle.name)}..."
              />
              <button class="pill-btn is-primary" type="submit">Send</button>
            </form>
          </div>`
        }`
      }
    </div>
  `;
}

function postToCircle(circleId, text, chip = "✨ Update", imageUrl = null, voiceNote = null) {
  const p = getProfile();
  const circle = state.circles.find((c) => c.id === circleId) || state.circles[0];
  circle.posts.push({
    id: "post_" + Date.now(),
    author: p.name,
    ageTag: `${p.age} · ${p.age >= 50 ? "50+ Club" : "Member"}`,
    avatar: p.avatar,
    time: "Just now",
    text,
    chip,
    imageUrl,
    voiceNote,
    reactions: { "👏 Wah!": 1, "💪 Shabash!": 0 }
  });
  saveState();
  playChime("success");
}

function compressImageFile(file, maxDim = 960, quality = 0.82) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        try {
          resolve(canvas.toDataURL("image/jpeg", quality));
        } catch {
          resolve(reader.result);
        }
      };
      img.onerror = () => resolve(reader.result);
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function openStoryViewer(storyId) {
  const idx = state.stories.findIndex((s) => s.id === storyId);
  if (idx < 0) return;
  const st = state.stories[idx];
  const hasImg = Boolean(st.imageUrl && typeof st.imageUrl === "string" && st.imageUrl.length > 10);
  openSheet(
    `
    <div style="position:relative; height:70dvh; max-height:520px; border-radius:26px; overflow:hidden; background:${hasImg ? "#0b0c0e" : "linear-gradient(155deg, #161a1e 0%, #0b0c0e 100%)"}; color:#f4f4f5; display:flex; flex-direction:column; justify-content:space-between;">
      ${
        hasImg
          ? `<img src="${escapeHtml(st.imageUrl)}" alt="" onerror="this.style.display='none'" style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover; z-index:0;" />`
          : ""
      }
      <div style="position:absolute; inset:0; background:linear-gradient(180deg, rgba(7,8,9,0.72) 0%, rgba(7,8,9,0.08) 28%, rgba(7,8,9,0.12) 68%, rgba(7,8,9,0.85) 100%); z-index:1; pointer-events:none;"></div>

      <!-- Tap Left / Right Navigation -->
      <button type="button" id="story-tap-prev" aria-label="Previous story" style="position:absolute; left:0; top:60px; bottom:72px; width:35%; z-index:2; background:transparent;"></button>
      <button type="button" id="story-tap-next" aria-label="Next story" style="position:absolute; right:0; top:60px; bottom:72px; width:65%; z-index:2; background:transparent;"></button>

      <!-- Top Overlay: Progress + Author + Close -->
      <div style="position:relative; z-index:3; padding:12px 14px;">
        <div style="display:grid; grid-template-columns:repeat(${state.stories.length}, 1fr); gap:4px; margin-bottom:10px;">
          ${state.stories
            .map(
              (_, i) => `<div style="height:2.5px; border-radius:999px; background:${i <= idx ? "#ffffff" : "rgba(255,255,255,0.28)"};"></div>`
            )
            .join("")}
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div style="display:flex; align-items:center; gap:9px;">
            <span class="profile-avatar" style="width:32px; height:32px; border:1.5px solid rgba(255,255,255,0.4);">${renderAvatar(st.authorId, st.avatar)}</span>
            <div>
              <strong style="display:block; font-size:0.86rem; color:#ffffff;">${escapeHtml(st.authorName)}</strong>
              <span style="font-size:0.66rem; color:rgba(255,255,255,0.72);">${escapeHtml(st.time)} · ${escapeHtml(st.streak)}</span>
            </div>
          </div>
          <button id="story-close-btn" type="button" style="width:32px; height:32px; border-radius:50%; background:rgba(255,255,255,0.16); color:#fff; font-size:0.9rem; display:grid; place-items:center; backdrop-filter:blur(8px);">✕</button>
        </div>
      </div>

      ${
        !hasImg
          ? `<div style="position:relative; z-index:1; text-align:center; padding:0 24px;">
               <strong style="font-family:var(--font-serif); font-size:1.75rem; font-weight:400; line-height:1.2; color:#f4f4f5;">${escapeHtml(st.caption)}</strong>
             </div>`
          : `<div></div>`
      }

      <!-- Bottom Overlay: Caption & Cheer -->
      <div style="position:relative; z-index:3; padding:14px; display:flex; align-items:center; justify-content:space-between; gap:10px;">
        <div style="flex:1; min-width:0;">
          ${hasImg ? `<p style="margin:0; font-size:0.86rem; font-weight:600; line-height:1.35; color:#ffffff; text-shadow:0 1px 6px rgba(0,0,0,0.6);">${escapeHtml(st.caption)}</p>` : ""}
        </div>
        <button class="pill-btn" id="story-clap-btn" type="button" style="background:rgba(255,255,255,0.18); color:#ffffff; border-color:rgba(255,255,255,0.3); backdrop-filter:blur(10px); flex-shrink:0;">Cheer</button>
      </div>
    </div>
    `,
    (panel) => {
      panel.querySelector("#story-close-btn").onclick = closeSheet;
      panel.querySelector("#story-clap-btn").onclick = () => {
        playChime("success");
        showToast(`Sent cheer to ${st.authorName}`);
      };
      panel.querySelector("#story-tap-prev").onclick = () => {
        if (idx > 0) openStoryViewer(state.stories[idx - 1].id);
        else closeSheet();
      };
      panel.querySelector("#story-tap-next").onclick = () => {
        if (idx < state.stories.length - 1) openStoryViewer(state.stories[idx + 1].id);
        else closeSheet();
      };
    }
  );
}

function openSocialComposerSheet(defaultToStory = false) {
  const p = getProfile();
  let chosenImage = null;
  openSheet(
    `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:14px;">
      <div>
        <span class="card-kicker">SHARE PROGRESS</span>
        <h3 style="margin:2px 0 0; font-family:var(--font-serif); font-size:1.5rem; font-weight:400;">New Post</h3>
      </div>
      <button class="pill-btn is-soft" id="comp-close-btn" type="button">Done</button>
    </div>

    <form id="social-post-form" class="form-grid">
      <div class="snap-dropzone" style="padding:16px;">
        <div id="social-pic-preview">
          <div class="biometric-frame" style="height:108px; margin-bottom:12px;" aria-hidden="true">
            <span class="bio-corner tl"></span>
            <span class="bio-corner tr"></span>
            <span class="bio-corner bl"></span>
            <span class="bio-corner br"></span>
            <div class="bio-scan-line"></div>
            <span class="bio-label">Select or Capture Photo</span>
          </div>
        </div>
        <input type="file" id="social-pic-input" accept="image/*" capture="environment" class="hidden" />
        <button class="pill-btn" id="pick-social-pic-btn" type="button" style="background:rgba(228,228,231,0.16); color:#ffffff; border-color:rgba(228,228,231,0.38); padding:9px 18px;">Upload Photo / Camera</button>
      </div>

      <div class="field-box">
        <label>Caption</label>
        <input class="text-input" name="caption" required placeholder="e.g. High-protein lunch &amp; 8,000 steps" />
      </div>

      <div class="field-box">
        <label>Tag (type your own or pick)</label>
        <input class="text-input" name="badge" id="social-tag-input" value="Training" placeholder="Type any custom tag..." />
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:6px;">
          ${["Ghar Meal", "Walk Streak", "Training", "Clean Sweet"]
            .map((tg) => `<button type="button" class="filter-pill" data-pick-social-tag="${tg}" style="padding:4px 10px; font-size:0.68rem;">${tg}</button>`)
            .join("")}
        </div>
      </div>

      <div class="field-box">
        <label>Destination</label>
        <select class="select-input" name="dest">
          <option value="both" ${defaultToStory ? "selected" : ""}>Feed + 24h Story</option>
          <option value="feed">Feed Only</option>
          <option value="story">24h Story Only</option>
        </select>
      </div>

      <button class="pill-btn is-primary" type="submit" style="width:100%; padding:12px;">Post as ${escapeHtml(p.name.split(" ")[0])}</button>
    </form>
    `,
    (panel) => {
      panel.querySelector("#comp-close-btn").onclick = closeSheet;
      const picInput = panel.querySelector("#social-pic-input");
      const preview = panel.querySelector("#social-pic-preview");
      const tagInput = panel.querySelector("#social-tag-input");
      panel.querySelectorAll("[data-pick-social-tag]").forEach((btn) => {
        btn.onclick = () => {
          if (tagInput) tagInput.value = btn.dataset.pickSocialTag;
        };
      });
      panel.querySelector("#pick-social-pic-btn").onclick = () => picInput.click();
      picInput.onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        chosenImage = await compressImageFile(file, 960, 0.82);
        preview.innerHTML = `<img src="${chosenImage}" alt="Upload preview" style="width:100%; max-height:150px; object-fit:cover; border-radius:14px; margin-bottom:10px;" />`;
      };

      panel.querySelector("#social-post-form").onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const caption = String(fd.get("caption")).trim();
        const badge = String(fd.get("badge") || "Update").trim();
        const dest = String(fd.get("dest"));
        const emoji = "•";

        if (dest === "both" || dest === "feed") {
          state.feedPosts.unshift({
            id: "fp_" + Date.now(),
            authorId: p.id,
            authorName: p.name,
            handle: `@${p.name.split(" ")[0].toLowerCase()}`,
            avatar: p.avatar,
            badge,
            time: "Just now",
            emoji,
            bg: "linear-gradient(135deg, #e4efe8 0%, #cde3d4 100%)",
            imageUrl: chosenImage,
            caption,
            likes: 1,
            liked: true,
            saved: false,
            comments: []
          });
        }
        if (dest === "both" || dest === "story") {
          state.stories.unshift({
            id: "st_" + Date.now(),
            authorId: p.id,
            authorName: p.name.split(" ")[0],
            avatar: p.avatar,
            streak: "Active Today",
            time: "Just now",
            emoji,
            bg: "linear-gradient(155deg, #e4efe8 0%, #c6e0cf 100%)",
            caption,
            imageUrl: chosenImage
          });
        }
        saveState();
        playChime("success");
        burstParticles();
        closeSheet();
        render();
        showToast("Posted to your Circles!");
      };
    }
  );
}

function openCreateGroupSheet() {
  const p = getProfile();
  openSheet(
    `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <h3 style="margin:0; font-size:1.12rem; font-weight:800;">Create a Health Group</h3>
      <button class="pill-btn is-soft" id="grp-close-btn" type="button">✕</button>
    </div>
    <p class="sub-copy" style="margin-bottom:12px;">Make a private group for your family, hostel, office, or colony morning walkers.</p>
    <form id="create-group-form" class="form-grid">
      <div class="field-box">
        <label>Group Name</label>
        <input class="text-input" name="name" required placeholder="e.g. Madhapur Morning Walkers" />
      </div>
      <div class="field-box">
        <label>Group Vibe / Goal</label>
        <input class="text-input" name="desc" required placeholder="e.g. Daily 6k steps, chai swaps & Sunday recipes" />
      </div>
      <div class="field-box">
        <label>Type</label>
        <select class="select-input" name="badge">
          <option value="Private · Family &amp; Friends">Private · Family &amp; Friends</option>
          <option value="Community · Colony Club">Community · Colony Club</option>
          <option value="Squad · Hostel / Gym">Squad · Hostel / Gym</option>
        </select>
      </div>
      <button class="pill-btn is-primary" type="submit">Create &amp; Open Group</button>
    </form>
    `,
    (panel) => {
      panel.querySelector("#grp-close-btn").onclick = closeSheet;
      panel.querySelector("#create-group-form").onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const id = "grp_" + Date.now();
        const name = String(fd.get("name")).trim();
        const desc = String(fd.get("desc")).trim();
        const badge = String(fd.get("badge"));
        state.circles.push({
          id,
          name,
          badge,
          desc,
          posts: [
            {
              id: "init_" + Date.now(),
              author: p.name,
              ageTag: `${p.age} · Founder`,
              avatar: p.avatar,
              time: "Just now",
              text: `Welcome to ${name}! Share your daily meal pics, walks & small wins here.`,
              chip: "🎉 Group Created",
              reactions: { "👏 Wah!": 1 }
            }
          ]
        });
        state.activeCircleId = id;
        state.circlesSubTab = "groups";
        saveState();
        playChime("success");
        burstParticles();
        closeSheet();
        render();
        showToast(`Created "${name}"!`);
      };
    }
  );
}

// =====================================================================
// MODALS / SHEETS
// =====================================================================
function openSheet(html, onBind) {
  const backdrop = document.getElementById("sheet-backdrop");
  const panel = document.getElementById("sheet-panel");
  const wasOpen = !backdrop.classList.contains("hidden");
  panel.style.animation = wasOpen ? "none" : "";
  panel.innerHTML = `<div class="sheet-grab"></div>${html}`;
  backdrop.classList.remove("hidden");
  backdrop.onclick = (e) => {
    if (e.target === backdrop) closeSheet();
  };
  if (onBind) onBind(panel);
}

function closeSheet() {
  clearInterval(recipeTimerInterval);
  clearInterval(breatheInterval);
  clearTimeout(meditationTimer);
  meditationActive = false;
  stopSpeech();
  modalRecipeState.timerRunning = false;
  document.getElementById("sheet-backdrop").classList.add("hidden");
}

function getExerciseFocusCopy(p) {
  const isSenior = p.age >= 50;
  if (p.goalMode === "loss") {
    return isSenior
      ? "3× Chair/Wall Strength (protects muscle & bones) + 20-min Daily Park/Indoor Cardio Walk"
      : "3× Home/Gym Strength (keeps muscle & hair thick) + 3× 20-min Brisk Cardio + 8k Steps";
  }
  if (p.goalMode === "gain") {
    return "3–4× Progressive Strength (Dumbbells/Gym) + Light 10-min Post-Meal Walks (skip excess cardio)";
  }
  return isSenior
    ? "2–3× Joint-Safe Home Strength + Comfortable 5,500 Daily Steps & Balance"
    : "2–3× Home/Gym Strength + 2× Fun Cardio/Walks for Stamina & Mood";
}

function openUnsafeCaloriePopup(attemptedKcal, sci) {
  const p = getProfile();
  openSheet(
    `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <span class="micro-badge" style="background:rgba(239,68,68,0.15); color:#f87171; border:1px solid rgba(239,68,68,0.4);">NOT SAFE · BELOW MINIMUM</span>
      <button class="pill-btn is-soft" id="unsafe-close-btn" type="button">Close</button>
    </div>
    <h3 style="margin:0 0 8px; font-family:var(--font-serif); font-size:1.5rem; font-weight:400;">${attemptedKcal} kcal/day is Too Low</h3>
    <p style="margin:0 0 12px; font-size:0.8rem; line-height:1.5; color:var(--ink-muted);">
      Going under your scientific floor of <strong>${sci.safeMinKcal} kcal/day</strong> risks muscle loss, hair fall, fatigue, and hormonal disruption.
    </p>
    <div class="bento-card" style="margin-bottom:14px; padding:14px;">
      <div class="card-kicker" style="margin-bottom:8px;">Minimum Daily Requirements</div>
      <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; text-align:center;">
        <div><strong style="display:block; font-size:0.9rem;">${sci.safeMinKcal}</strong><span style="font-size:0.64rem; color:var(--ink-muted);">Min kcal</span></div>
        <div><strong style="display:block; font-size:0.9rem;">${sci.minProteinG}g</strong><span style="font-size:0.64rem; color:var(--ink-muted);">Min Protein</span></div>
        <div><strong style="display:block; font-size:0.9rem;">${sci.minFatG}g</strong><span style="font-size:0.64rem; color:var(--ink-muted);">Min Fats</span></div>
      </div>
    </div>
    <button class="pill-btn is-primary" id="unsafe-fix-safe-btn" type="button" style="width:100%; padding:12px;">
      Set to Safe Minimum (${sci.safeMinKcal} kcal)
    </button>
    `,
    (panel) => {
      panel.querySelector("#unsafe-close-btn").onclick = closeSheet;
      panel.querySelector("#unsafe-fix-safe-btn").onclick = () => {
        p.desiredDeficitKcal = Math.max(0, sci.tdee - sci.safeMinKcal);
        p.dailyBudgetKcal = sci.safeMinKcal;
        saveState();
        playChime("success");
        closeSheet();
        render();
        showToast(`Updated to safe minimum: ${sci.safeMinKcal} kcal`);
      };
    }
  );
}

function openNutrientLimitsSheet() {
  const p = getProfile();
  const sci = computeScientificTargets(p);
  openSheet(
    `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:14px;">
      <div>
        <span class="card-kicker">SCIENCE-BASED TARGETS</span>
        <h3 style="margin:2px 0 0; font-family:var(--font-serif); font-size:1.5rem; font-weight:400;">${escapeHtml(p.name)}'s Daily Limits</h3>
      </div>
      <button class="pill-btn is-soft" id="sci-close-btn" type="button">Done</button>
    </div>

    <div class="bento-card" style="margin-bottom:12px;">
      <div class="card-kicker" style="margin-bottom:6px;">Choose Your Desired Deficit</div>
      <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
        ${[250, 400, 500, 750, 1000]
          .map(
            (def) => `
          <button type="button" class="filter-pill ${sci.desiredDeficit === def ? "is-active" : ""}" data-set-deficit="${def}">−${def} kcal</button>`
          )
          .join("")}
      </div>
      <div style="font-size:0.72rem; color:var(--ink-muted); margin-bottom:10px;">
        TDEE ${sci.tdee} − ${sci.desiredDeficit} = <strong>${sci.kcal} kcal/day</strong> · Safe Floor: <strong>${sci.safeMinKcal} kcal</strong>
      </div>

      <div class="card-kicker" style="margin-bottom:4px;">${escapeHtml(sci.bodyLabel)}</div>
      <p style="margin:0 0 12px; font-size:0.76rem; color:var(--ink-muted); line-height:1.45;">${escapeHtml(sci.bodyNote)} (Min ${sci.minProteinG}g protein · ${sci.minFatG}g fat · ${sci.minFiberG}g fiber)</p>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <div style="padding:10px; border-radius:14px; background:var(--card-soft);">
          <span style="display:block; font-size:0.62rem; color:var(--ink-muted);">DAILY CALORIES</span>
          <strong style="font-size:1rem;">${sci.kcal} kcal</strong>
        </div>
        <div style="padding:10px; border-radius:14px; background:var(--card-soft);">
          <span style="display:block; font-size:0.62rem; color:var(--ink-muted);">PROTEIN RANGE</span>
          <strong style="font-size:1rem;">${sci.proteinG}–${sci.proteinMaxG}g</strong>
        </div>
        <div style="padding:10px; border-radius:14px; background:var(--card-soft);">
          <span style="display:block; font-size:0.62rem; color:var(--ink-muted);">CARBS TARGET</span>
          <strong style="font-size:1rem;">${sci.carbsG}g / day</strong>
        </div>
        <div style="padding:10px; border-radius:14px; background:var(--card-soft);">
          <span style="display:block; font-size:0.62rem; color:var(--ink-muted);">HEALTHY FATS</span>
          <strong style="font-size:1rem;">${sci.fatsG}g / day</strong>
        </div>
        <div style="padding:10px; border-radius:14px; background:var(--card-soft);">
          <span style="display:block; font-size:0.62rem; color:var(--ink-muted);">FIBER MINIMUM</span>
          <strong style="font-size:1rem;">${sci.fiberG}g / day</strong>
        </div>
        <div style="padding:10px; border-radius:14px; background:var(--card-soft);">
          <span style="display:block; font-size:0.62rem; color:var(--ink-muted);">IRON &amp; CALCIUM</span>
          <strong style="font-size:0.86rem;">${sci.ironMg} · ${sci.calciumMg}</strong>
        </div>
      </div>
    </div>
    <button class="pill-btn is-primary" id="sci-reconfig-btn" type="button" style="width:100%;">Update Body Type &amp; Weight</button>
    `,
    (panel) => {
      panel.querySelector("#sci-close-btn").onclick = closeSheet;
      panel.querySelector("#sci-reconfig-btn").onclick = openOnboardingSheet;
      panel.querySelectorAll("[data-set-deficit]").forEach((btn) => {
        btn.onclick = () => {
          const def = Number(btn.dataset.setDeficit);
          p.desiredDeficitKcal = def;
          const nextSci = computeScientificTargets(p);
          p.dailyBudgetKcal = nextSci.kcal;
          p.carbsTargetG = nextSci.carbsG;
          saveState();
          render();
          if (nextSci.isUnsafeDeficit) {
            openUnsafeCaloriePopup(nextSci.kcal, nextSci);
          } else {
            playChime("tap");
            openNutrientLimitsSheet();
          }
        };
      });
    }
  );
}

function openOnboardingSheet() {
  openSheet(
    `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:12px;">
      <div>
        <span class="card-kicker">15-SECOND PERSONAL SETUP</span>
        <h3 style="margin:2px 0 0; font-family:var(--font-serif); font-size:1.55rem; font-weight:400;">Your Body, Your Plan</h3>
      </div>
      <button class="pill-btn is-soft" id="onb-skip-btn" type="button">Demo Mode</button>
    </div>
    <form id="onb-form" class="form-grid">
      <div class="field-box"><label>First Name</label><input class="text-input" name="name" required placeholder="e.g. Aarav / Priya" /></div>
      <div class="bento-grid-2">
        <div class="field-box"><label>Age</label><input class="text-input" name="age" type="number" min="15" max="90" value="26" required /></div>
        <div class="field-box"><label>Gender</label>
          <select class="select-input" name="gender">
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
        </div>
      </div>
      <div class="bento-grid-2">
        <div class="field-box"><label>Height (cm)</label><input class="text-input" name="height" type="number" min="130" max="220" value="168" required /></div>
        <div class="field-box"><label>Weight (kg)</label><input class="text-input" name="weight" type="number" min="35" max="180" value="66" required /></div>
      </div>
      <div class="bento-grid-2">
        <div class="field-box"><label>Body Type</label>
          <select class="select-input" name="bodyType">
            <option value="Athletic / Mesomorph">Athletic / Mesomorph</option>
            <option value="Lean / Ectomorph">Lean / Ectomorph</option>
            <option value="Curvy / Endomorph">Curvy / Endomorph</option>
          </select>
        </div>
        <div class="field-box"><label>Goal</label>
          <select class="select-input" name="goalMode">
            <option value="loss">Fat Loss</option>
            <option value="maintain">Maintain &amp; Tone</option>
            <option value="gain">Build Muscle</option>
          </select>
        </div>
      </div>
      <div class="field-box"><label>Diet</label>
        <select class="select-input" name="diet">
          <option value="nonveg">All Diets (Veg + Non-Veg)</option>
          <option value="egg">Eggetarian (Veg + Egg)</option>
          <option value="veg">Pure Veg</option>
        </select>
      </div>
      <button class="pill-btn is-primary" type="submit" style="width:100%; padding:12px;">Calculate My Scientific Targets</button>
    </form>
    `,
    (panel) => {
      panel.querySelector("#onb-skip-btn").onclick = () => {
        state.onboarded = true;
        saveState();
        closeSheet();
      };
      panel.querySelector("#onb-form").onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const name = String(fd.get("name") || "You").trim();
        const age = Number(fd.get("age")) || 26;
        const gender = String(fd.get("gender") || "female");
        const heightCm = Number(fd.get("height")) || 168;
        const weightKg = Number(fd.get("weight")) || 66;
        const bodyType = String(fd.get("bodyType") || "Athletic / Mesomorph");
        const goalMode = String(fd.get("goalMode") || "loss");
        const diet = String(fd.get("diet") || "nonveg");

        const tempProf = { age, gender, heightCm, weightKg, bodyType, goalMode };
        const sci = computeScientificTargets(tempProf);
        const id = "me_" + Date.now();
        const newProf = ensureProfileDefaults({
          id,
          name,
          age,
          gender,
          weightKg,
          heightCm,
          bodyType,
          goal: goalMode === "loss" ? "Fat Loss & Tone" : goalMode === "gain" ? "Muscle & Strength" : "Longevity & Energy",
          goalMode,
          targetWeightKg: goalMode === "loss" ? Math.max(45, weightKg - 4) : weightKg,
          diet,
          equipment: "mat",
          avatar: name.slice(0, 1).toUpperCase(),
          calmMode: age >= 50,
          dailyBudgetKcal: sci.kcal,
          proteinTargetG: sci.proteinG,
          fiberTargetG: sci.fiberG,
          carbsTargetG: sci.carbsG,
          stepsTarget: age >= 50 ? 6000 : 8000,
          stepsToday: 0,
          waterGlasses: 0,
          mood: "Calm",
          stress: "Low",
          sleepHours: 7.5,
          cycleDay: gender === "female" && age < 50 ? 12 : null,
          cycleLength: 28,
          cycleSymptoms: [],
          weeklySteps: [0, 0, 0, 0, 0, 0, 0],
          weeklySleep: [7, 7, 7, 7, 7, 7, 7],
          mealsToday: []
        });
        state.profiles.unshift(newProf);
        state.activeProfileId = id;
        state.onboarded = true;
        saveState();
        playChime("success");
        closeSheet();
        render();
        showToast(`Targets ready: ${sci.kcal} kcal · ${sci.proteinG}g protein`);
      };
    }
  );
}

function openDietitianSheet() {
  const p = getProfile();
  const plan = DIETITIAN_PLANS[p.dietitianKey] || DIETITIAN_PLANS.athletic;
  const diffKg = Number(((p.weightKg || 65) - (p.targetWeightKg || p.weightKg || 65)).toFixed(1));
  const estWeeks = p.goalMode === "maintain" ? 0 : Math.max(2, Math.round((Math.abs(diffKg) || 3) / 0.45));

  openSheet(
    `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
      <div>
        <span class="micro-badge">🩺 Body-Type Dietitian Plan</span>
        <h3 style="margin:6px 0 0; font-size:1.12rem; font-weight:800;">${escapeHtml(plan.title)}</h3>
      </div>
      <button class="pill-btn is-soft" id="diet-close-btn" type="button">Done</button>
    </div>

    <!-- Goal Mode: Weight Loss vs Stay Healthy vs Muscle Gain -->
    <div class="bento-card" style="padding:12px; margin-bottom:10px;">
      <strong style="display:block; font-size:0.78rem; margin-bottom:6px;">Your Goal</strong>
      <div class="filter-wrap" style="margin-bottom:10px;">
        ${[
          ["loss", "🔥 Weight Loss"],
          ["maintain", "🌿 Stay Healthy (No Loss)"],
          ["gain", "💪 Muscle Gain"]
        ]
          .map(
            ([gm, lbl]) => `<button class="filter-pill ${p.goalMode === gm ? "is-active" : ""}" data-pick-goal="${gm}" type="button">${lbl}</button>`
          )
          .join("")}
      </div>

      <div class="bento-grid-2">
        <div class="field-box">
          <label>Current Weight (kg)</label>
          <input class="text-input" id="diet-cur-wt" type="number" min="35" max="180" value="${p.weightKg}" />
        </div>
        <div class="field-box">
          <label>${p.goalMode === "maintain" ? "Healthy Weight (kg)" : "Ideal Target (kg)"}</label>
          <input class="text-input" id="diet-target-wt" type="number" min="35" max="180" value="${p.targetWeightKg}" ${p.goalMode === "maintain" ? "disabled" : ""} />
        </div>
      </div>

      <div style="margin-top:8px; font-size:0.76rem; color:var(--matcha); font-weight:700;">
        ${
          p.goalMode === "maintain"
            ? `Maintaining ${p.weightKg} kg — focus on energy, hair, strength & zero diet stress.`
            : p.goalMode === "loss"
            ? diffKg > 0
              ? `${diffKg} kg to lose safely (~${estWeeks} weeks at 0.45 kg/wk so hair & muscle stay strong).`
              : `Target reached! Maintain gently with balanced home meals.`
            : `${Math.abs(diffKg) || 3} kg lean strength goal (~${estWeeks} weeks steady surplus).`
        }
      </div>
    </div>

    <!-- Exercise Focus: Home Workout vs Cardio -->
    <div class="bento-card" style="background:var(--lavender-soft); color:var(--lavender-ink); border-color:transparent; margin-bottom:10px;">
      <strong style="display:block; font-size:0.8rem; margin-bottom:4px;">🏃 Recommended Exercise Focus (Home / Cardio / Gym)</strong>
      <p style="margin:0 0 8px; font-size:0.78rem; line-height:1.4;">${escapeHtml(getExerciseFocusCopy(p))}</p>
      <button class="pill-btn" id="diet-open-move-btn" type="button" style="background:rgba(255,255,255,0.8); color:#231b4a;">Open Move &amp; Cardio Plans →</button>
    </div>

    <div class="filter-scroll" style="padding-bottom:6px;">
      ${[
        ["lean", "Lean / Hardgainer"],
        ["athletic", "Athletic / Balanced"],
        ["endomorph", "Belly-Fat / Recomp"],
        ["senior50", "50+ Muscle Protect"]
      ]
        .map(
          ([k, lbl]) => `<button class="filter-pill ${p.dietitianKey === k ? "is-active" : ""}" data-pick-dtype="${k}" type="button">${lbl}</button>`
        )
        .join("")}
    </div>

    <div class="bento-card" style="background:var(--matcha-soft); border-color:transparent; margin-bottom:10px;">
      <strong style="display:block; font-size:0.82rem; color:var(--matcha); margin-bottom:4px;">${escapeHtml(plan.pace)}</strong>
      <p style="margin:0; font-size:0.78rem; line-height:1.42;">${escapeHtml(plan.why)}</p>
    </div>

    <strong style="display:block; font-size:0.82rem; margin-bottom:6px;">Daily Indian Meal Blueprint</strong>
    <div class="stack-12" style="gap:6px; margin-bottom:12px;">
      ${plan.schedule
        .map(
          (row) => `
        <div class="scan-item-row" style="flex-direction:column; align-items:flex-start; gap:2px;">
          <strong style="font-size:0.74rem; color:var(--matcha);">${escapeHtml(row.slot)}</strong>
          <span style="font-size:0.78rem;">${escapeHtml(row.meal)}</span>
        </div>`
        )
        .join("")}
    </div>

    <strong style="display:block; font-size:0.82rem; margin-bottom:6px;">8-Week Safe Journey</strong>
    <div class="stack-12" style="gap:7px;">
      ${plan.phases
        .map(
          (ph) => `
        <div class="journey-step">
          <strong style="display:block; font-size:0.76rem; color:var(--matcha);">${escapeHtml(ph.week)}</strong>
          <span style="font-size:0.78rem; color:var(--ink-muted);">${escapeHtml(ph.focus)}</span>
        </div>`
        )
        .join("")}
    </div>
    `,
    (panel) => {
      panel.querySelector("#diet-close-btn").onclick = closeSheet;
      panel.querySelector("#diet-open-move-btn").onclick = () => {
        closeSheet();
        setTab("move");
      };
      panel.querySelectorAll("[data-pick-goal]").forEach((btn) => {
        btn.onclick = () => {
          p.goalMode = btn.dataset.pickGoal;
          p.dailyBudgetKcal = Math.round(
            p.weightKg * (p.goalMode === "loss" ? 25 : p.goalMode === "gain" ? 33 : 29)
          );
          if (p.goalMode === "maintain") p.targetWeightKg = p.weightKg;
          saveState();
          playChime("tap");
          render();
          openDietitianSheet();
        };
      });
      panel.querySelector("#diet-cur-wt").onchange = (e) => {
        p.weightKg = Math.max(35, Number(e.target.value) || p.weightKg);
        saveState();
        render();
        openDietitianSheet();
      };
      const tw = panel.querySelector("#diet-target-wt");
      if (tw) {
        tw.onchange = (e) => {
          p.targetWeightKg = Math.max(35, Number(e.target.value) || p.targetWeightKg);
          saveState();
          openDietitianSheet();
        };
      }
      panel.querySelectorAll("[data-pick-dtype]").forEach((btn) => {
        btn.onclick = () => {
          p.dietitianKey = btn.dataset.pickDtype;
          saveState();
          playChime("tap");
          openDietitianSheet();
        };
      });
    }
  );
}

function openAddMedSheet() {
  const p = getProfile();
  openSheet(
    `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <h3 style="margin:0; font-size:1.1rem; font-weight:800;">Enroll Medicine / Vitamin</h3>
      <button class="pill-btn is-soft" id="med-close-btn" type="button">✕</button>
    </div>
    <p class="sub-copy" style="margin-bottom:10px;">Once enrolled, it stays saved on ${escapeHtml(p.name)}'s daily/weekly schedule.</p>
    <form id="add-med-form" class="form-grid">
      <div class="field-box"><label>Medicine or Supplement Name</label><input class="text-input" name="name" required placeholder="e.g. Vitamin D3 60k / Iron / Biotin / Thyroid" /></div>
      <div class="bento-grid-2">
        <div class="field-box"><label>Frequency</label>
          <select class="select-input" name="freq">
            <option value="Daily">Daily</option>
            <option value="Twice Daily">Twice Daily</option>
            <option value="Weekly">Weekly</option>
            <option value="Monthly">Monthly</option>
          </select>
        </div>
        <div class="field-box"><label>When / Day</label>
          <select class="select-input" name="time">
            <option value="Morning (Empty Stomach)">Morning (Empty Stomach)</option>
            <option value="After Breakfast">After Breakfast</option>
            <option value="After Lunch">After Lunch</option>
            <option value="Before Bedtime">Before Bedtime</option>
            <option value="Every Sunday">Every Sunday</option>
            <option value="Every Wednesday">Every Wednesday</option>
            <option value="1st of Month">1st of Month</option>
          </select>
        </div>
      </div>
      <button class="pill-btn is-primary" type="submit">Enroll to ${escapeHtml(p.name)}'s Schedule</button>
    </form>
    `,
    (panel) => {
      panel.querySelector("#med-close-btn").onclick = closeSheet;
      panel.querySelector("#add-med-form").onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        if (!Array.isArray(p.medicines)) p.medicines = [];
        p.medicines.push({
          id: "med_" + Date.now(),
          name: String(fd.get("name")).trim(),
          freq: String(fd.get("freq")),
          time: String(fd.get("time")),
          taken: false
        });
        saveState();
        playChime("success");
        closeSheet();
        render();
        showToast("Enrolled to medicine schedule!");
      };
    }
  );
}

function openProfileSheet() {
  const p = getProfile();
  openSheet(
    `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:14px;">
      <div>
        <span style="display:block; font-size:0.62rem; font-weight:700; letter-spacing:0.14em; color:var(--terracotta);">ROZFIT PRIVÉ · INNER CIRCLE</span>
        <h3 style="margin:2px 0 0; font-family:var(--font-serif); font-size:1.55rem; font-weight:400; line-height:1.05;">Member <span style="font-style:italic;">Vault</span></h3>
      </div>
      <button class="pill-btn is-soft" id="close-sheet-btn" type="button">Done</button>
    </div>

    <!-- Brushed Obsidian & Champagne Hero Member Card -->
    <div class="prive-pass" style="padding:18px; margin-bottom:14px; border-radius:24px; align-items:center;">
      <div style="padding:2px; border-radius:50%; background:linear-gradient(135deg, #e4e4e7, #2eb886); flex-shrink:0;">
        <span class="profile-avatar" style="width:66px; height:66px; font-size:1.5rem; border:2px solid #121512;">${renderAvatar(p.id, p.avatar)}</span>
      </div>
      <div style="flex:1; min-width:0;">
        <span style="display:block; font-size:0.6rem; font-weight:700; letter-spacing:0.12em; color:#e4e4e7;">FOUNDING MEMBER · ${p.age} YRS</span>
        <strong style="display:block; font-size:1.05rem; font-weight:600; margin:2px 0 10px;">${escapeHtml(p.name)}</strong>
        <input type="file" id="profile-pic-upload" accept="image/*" class="hidden" />
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button class="pill-btn" id="btn-upload-avatar" type="button" style="background:rgba(228,228,231,0.18); color:#f6f2e9; border-color:rgba(228,228,231,0.4);">${state.avatarImages?.[p.id] ? "Change Photo" : "Add Photo"}</button>
          ${state.avatarImages?.[p.id] ? `<button class="pill-btn" id="btn-remove-avatar" type="button" style="background:rgba(255,255,255,0.08); color:rgba(246,242,233,0.8); border-color:transparent;">Remove</button>` : ""}
          <button class="pill-btn" id="btn-sign-out" type="button" style="background:rgba(200,90,68,0.28); color:#ffd8cf; border-color:rgba(200,90,68,0.5);">Sign Out</button>
        </div>
      </div>
    </div>

    <div class="card-kicker" style="margin-bottom:8px;">Family &amp; Circle Profiles</div>
    <div class="stack-12" style="gap:8px; margin-bottom:14px;">
      ${state.profiles
        .map(
          (prof) => `
        <button class="exercise-card" data-pick-prof="${escapeHtml(prof.id)}" type="button" style="text-align:left; padding:12px 14px; ${prof.id === p.id ? "border-color:rgba(228,228,231,0.5); box-shadow:inset 3px 0 0 #e4e4e7, var(--shadow-card);" : ""}">
          <span class="profile-avatar" style="width:42px; height:42px;">${renderAvatar(prof.id, prof.avatar)}</span>
          <div style="flex:1; min-width:0;">
            <strong style="display:block; font-size:0.9rem;">${escapeHtml(prof.name)}</strong>
            <span style="font-size:0.72rem; color:var(--ink-muted);">${escapeHtml(prof.goal)}</span>
          </div>
          <span class="micro-badge" style="${prof.id === p.id ? "background:rgba(228,228,231,0.18); color:var(--terracotta); border:1px solid rgba(228,228,231,0.4);" : ""}">${prof.id === p.id ? "Active" : "Switch"}</span>
        </button>`
        )
        .join("")}
    </div>

    <div class="bento-card" style="margin-bottom:12px;">
      <div class="card-kicker" style="margin-bottom:8px;">Experience Preferences</div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button class="filter-pill ${p.calmMode ? "is-active" : ""}" id="sheet-toggle-calm" type="button">50+ Large Editorial Type</button>
        <button class="filter-pill ${state.soundOn ? "is-active" : ""}" id="sheet-toggle-sound" type="button">Ambient Chimes</button>
        <button class="filter-pill" id="sheet-cycle-lang" type="button">Language: ${LANG_LABELS[state.lang] || "English"}</button>
        <button class="filter-pill" id="sheet-open-music" type="button">Music Apps</button>
      </div>
    </div>

    <details class="bento-card">
      <summary style="font-weight:700; font-size:0.84rem; cursor:pointer; letter-spacing:0.01em;">+ Invite New Family Member</summary>
      <form id="add-member-form" class="form-grid" style="margin-top:12px;">
        <div class="field-box"><label>Name</label><input class="text-input" name="name" required placeholder="e.g. Chitti / Grandma / Aarav" /></div>
        <div class="bento-grid-2">
          <div class="field-box"><label>Age</label><input class="text-input" name="age" type="number" min="14" max="95" value="30" required /></div>
          <div class="field-box"><label>Gender</label>
            <select class="select-input" name="gender">
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </div>
        </div>
        <div class="bento-grid-2">
          <div class="field-box"><label>Weight (kg)</label><input class="text-input" name="weight" type="number" min="35" max="180" value="65" required /></div>
          <div class="field-box"><label>Diet</label>
            <select class="select-input" name="diet">
              <option value="veg">Pure Veg</option>
              <option value="egg">Eggetarian</option>
              <option value="nonveg">Non-Veg</option>
            </select>
          </div>
        </div>
        <div class="field-box"><label>Equipment Available</label>
          <select class="select-input" name="equipment">
            <option value="mat">Home Mat / No Equipment</option>
            <option value="dumbbells">Dumbbells at Home</option>
            <option value="gym">Full Gym</option>
          </select>
        </div>
        <button class="pill-btn is-primary" type="submit">Create Personalized Plan</button>
      </form>
    </details>
    `,
    (panel) => {
      panel.querySelector("#close-sheet-btn").onclick = closeSheet;
      const signOutBtn = panel.querySelector("#btn-sign-out");
      if (signOutBtn) {
        signOutBtn.onclick = async () => {
          closeSheet();
          await signOutUser();
          authState.session = null;
          authState.user = null;
          authState.needsProfileSetup = false;
          authState.emailStep = "enter_email";
          state.profiles = [makeEmptyProfile("pending", "")];
          state.activeProfileId = "pending";
          render();
          showToast("Signed out cleanly");
        };
      }
      const upBtn = panel.querySelector("#btn-upload-avatar");
      const upInp = panel.querySelector("#profile-pic-upload");
      if (upBtn && upInp) {
        upBtn.onclick = () => upInp.click();
        upInp.onchange = (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = () => openAvatarCropperSheet(reader.result);
          reader.readAsDataURL(f);
        };
      }
      const remBtn = panel.querySelector("#btn-remove-avatar");
      if (remBtn) {
        remBtn.onclick = () => {
          delete state.avatarImages[p.id];
          saveState();
          render();
          openProfileSheet();
          showToast("DP removed");
        };
      }
      panel.querySelectorAll("[data-pick-prof]").forEach((btn) => {
        btn.onclick = () => {
          closeSheet();
          switchProfile(btn.dataset.pickProf);
        };
      });
      panel.querySelector("#sheet-toggle-calm").onclick = () => {
        p.calmMode = !p.calmMode;
        saveState();
        syncShellChrome();
        openProfileSheet();
      };
      panel.querySelector("#sheet-toggle-sound").onclick = () => {
        state.soundOn = !state.soundOn;
        saveState();
        syncShellChrome();
        openProfileSheet();
      };
      const langBtn = panel.querySelector("#sheet-cycle-lang");
      if (langBtn) {
        langBtn.onclick = () => {
          const idx = LANG_ORDER.indexOf(state.lang);
          state.lang = LANG_ORDER[(idx + 1) % LANG_ORDER.length];
          saveState();
          syncShellChrome();
          render();
          openProfileSheet();
        };
      }
      const musicBtn = panel.querySelector("#sheet-open-music");
      if (musicBtn) musicBtn.onclick = openMusicSheet;
      panel.querySelector("#add-member-form").onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const name = String(fd.get("name")).trim();
        const age = Number(fd.get("age")) || 30;
        const gender = String(fd.get("gender"));
        const weightKg = Number(fd.get("weight")) || 65;
        const diet = String(fd.get("diet"));
        const equipment = String(fd.get("equipment"));
        const id = "prof_" + Date.now();
        const isSenior = age >= 50;
        const newProf = {
          id,
          name,
          avatar: name.charAt(0).toUpperCase(),
          age,
          gender,
          weightKg,
          heightCm: 165,
          bodyType: isSenior ? "50+ Muscle & Bone Care" : "Balanced Everyday",
          goal: isSenior ? "Protect Muscle, Joints & Energy" : "Daily Energy, Strength & Glow",
          diet,
          equipment,
          calmMode: isSenior,
          cycleTracking: gender === "female" && age < 47,
          cycleDay: 14,
          cycleLength: 28,
          menopauseMode: gender === "female" && age >= 47,
          dailyBudgetKcal: Math.round(weightKg * (gender === "male" ? 29 : 27)),
          proteinTargetG: Math.round(weightKg * (isSenior ? 1.25 : 1.4)),
          fiberTargetG: 28,
          stepsTarget: isSenior ? 5500 : 8000,
          stepsToday: 2400,
          sleepHours: 7.2,
          mood: "Fresh",
          stress: "Low",
          waterGlasses: 4,
          hairFocus: true,
          note: "Custom family plan created!",
          mealsToday: [],
          weeklySteps: [4500, 5200, 6100, 5900, 6400, 2400, 5000],
          weeklySleep: [7.0, 7.2, 6.8, 7.5, 7.1, 7.2, 7.0],
          consistencyDots: [2, 2, 3, 2, 3, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3, 3]
        };
        state.profiles.push(newProf);
        closeSheet();
        switchProfile(id);
      };
    }
  );
}

function openAvatarCropperSheet(rawDataUrl) {
  const p = getProfile();
  let zoom = 1.15;
  let offsetX = 0;
  let offsetY = 0;

  openSheet(
    `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <h3 style="margin:0; font-size:1.12rem; font-weight:800;">Crop Profile DP</h3>
      <button class="pill-btn is-soft" id="crop-cancel-btn" type="button">Back</button>
    </div>
    <p class="sub-copy" style="margin-bottom:12px;">Zoom and center your photo cleanly inside the circle.</p>

    <div style="display:flex; justify-content:center; margin-bottom:14px;">
      <div id="crop-circle-frame" style="width:168px; height:168px; border-radius:50%; overflow:hidden; position:relative; border:3px solid var(--matcha); background:var(--card-soft); box-shadow:0 12px 26px rgba(0,0,0,0.14);">
        <img id="crop-preview-img" src="${rawDataUrl}" alt="Crop preview" style="width:100%; height:100%; object-fit:cover; transform-origin:center; transform:translate(0px, 0px) scale(1.15); pointer-events:none;" />
      </div>
    </div>

    <div class="bento-card stack-12" style="gap:8px; margin-bottom:12px;">
      <div>
        <div style="display:flex; justify-content:space-between; font-size:0.75rem; font-weight:700;"><span>Zoom</span><span id="crop-zoom-lbl">1.15×</span></div>
        <input type="range" id="crop-zoom" min="1" max="2.6" step="0.05" value="1.15" style="width:100%; accent-color:var(--matcha);" />
      </div>
      <div>
        <div style="display:flex; justify-content:space-between; font-size:0.75rem; font-weight:700;"><span>Move Left / Right</span></div>
        <input type="range" id="crop-x" min="-60" max="60" step="1" value="0" style="width:100%; accent-color:var(--matcha);" />
      </div>
      <div>
        <div style="display:flex; justify-content:space-between; font-size:0.75rem; font-weight:700;"><span>Move Up / Down</span></div>
        <input type="range" id="crop-y" min="-60" max="60" step="1" value="0" style="width:100%; accent-color:var(--matcha);" />
      </div>
    </div>

    <button class="pill-btn is-primary" id="crop-save-btn" type="button" style="width:100%;">✓ Save Cropped DP</button>
    `,
    (panel) => {
      const imgEl = panel.querySelector("#crop-preview-img");
      const zoomLbl = panel.querySelector("#crop-zoom-lbl");
      const updatePreview = () => {
        imgEl.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${zoom})`;
        zoomLbl.textContent = `${zoom.toFixed(2)}×`;
      };

      panel.querySelector("#crop-zoom").oninput = (e) => { zoom = Number(e.target.value); updatePreview(); };
      panel.querySelector("#crop-x").oninput = (e) => { offsetX = Number(e.target.value); updatePreview(); };
      panel.querySelector("#crop-y").oninput = (e) => { offsetY = Number(e.target.value); updatePreview(); };
      panel.querySelector("#crop-cancel-btn").onclick = openProfileSheet;

      panel.querySelector("#crop-save-btn").onclick = () => {
        const im = new Image();
        im.onload = () => {
          const size = 256;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          ctx.beginPath();
          ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
          ctx.clip();

          const scaleBase = Math.max(size / im.width, size / im.height);
          const drawW = im.width * scaleBase * zoom;
          const drawH = im.height * scaleBase * zoom;
          const factor = size / 168;
          const dx = (size - drawW) / 2 + offsetX * factor;
          const dy = (size - drawH) / 2 + offsetY * factor;
          ctx.drawImage(im, dx, dy, drawW, drawH);

          state.avatarImages[p.id] = canvas.toDataURL("image/png");
          saveState();
          playChime("success");
          render();
          openProfileSheet();
          showToast("Cropped DP saved!");
        };
        im.src = rawDataUrl;
      };
    }
  );
}

// Real ingredient portion photos (zero cartoon SVGs)
function getIngredientImg(text = "", isWeb = false, rawName = "") {
  if (isWeb && rawName) {
    return `<img src="https://www.themealdb.com/images/ingredients/${encodeURIComponent(rawName)}-Small.png" alt="${escapeHtml(rawName)}" loading="lazy" onerror="this.src='./assets/ingredients/oats.png'" />`;
  }
  const s = `${rawName} ${text}`.toLowerCase();
  let file = "oats.png";
  if (s.includes("prawn") || s.includes("shrimp")) file = "prawns.png";
  else if (s.includes("salmon") || s.includes("fish") || s.includes("surmai") || s.includes("tilapia") || s.includes("rohu")) file = "salmon.png";
  else if (s.includes("chicken") || s.includes("keema")) file = "chicken.png";
  else if (s.includes("egg")) file = "egg.png";
  else if (s.includes("tofu")) file = "tofu.png";
  else if (s.includes("curd") || s.includes("dahi") || s.includes("yogurt")) file = "yogurt.png";
  else if (s.includes("coconut")) file = "coconut.png";
  else if (s.includes("milk")) file = "milk.png";
  else if (s.includes("paneer") || s.includes("butter") || s.includes("ghee") || s.includes("feta") || s.includes("cheese")) file = "butter.png";
  else if (s.includes("zucchini")) file = "zucchini.png";
  else if (s.includes("cucumber")) file = "cucumber.png";
  else if (s.includes("lettuce")) file = "lettuce.png";
  else if (s.includes("broccoli")) file = "broccoli.png";
  else if (s.includes("sweet potato")) file = "sweet_potato.png";
  else if (s.includes("tomato")) file = "tomato.png";
  else if (s.includes("onion") || s.includes("shallot")) file = "onion.png";
  else if (s.includes("garlic")) file = "garlic.png";
  else if (s.includes("pepper")) file = "pepper.png";
  else if (s.includes("ginger")) file = "ginger.png";
  else if (s.includes("coriander") || s.includes("parsley") || s.includes("mint")) file = "coriander.png";
  else if (s.includes("cinnamon")) file = "cinnamon.png";
  else if (s.includes("honey") || s.includes("maple") || s.includes("jaggery")) file = "honey.png";
  else if (s.includes("strawberr") || s.includes("berry") || s.includes("berries")) file = "strawberry.png";
  else if (s.includes("mango")) file = "mango.png";
  else if (s.includes("banana")) file = "banana.png";
  else if (s.includes("lemon") || s.includes("lime") || s.includes("amla")) file = "lemon.png";
  else if (s.includes("avocado")) file = "avocado.png";
  else if (s.includes("wrap") || s.includes("roti") || s.includes("tortilla") || s.includes("chapati")) file = "tortilla.png";
  else if (s.includes("spinach") || s.includes("palak") || s.includes("curry") || s.includes("greens") || s.includes("salad")) file = "spinach.png";
  else if (s.includes("almond") || s.includes("walnut") || s.includes("peanut") || s.includes("nut") || s.includes("seed") || s.includes("chia") || s.includes("date")) file = "almonds.png";
  else if (s.includes("chickpea") || s.includes("rajma") || s.includes("chana") || s.includes("soya") || s.includes("moong") || s.includes("dal") || s.includes("sprout")) file = "chickpeas.png";
  else if (s.includes("cocoa") || s.includes("choco") || s.includes("coffee") || s.includes("tiramisu")) file = "cocoa.png";
  else if (s.includes("rice") || s.includes("poha")) file = "rice.png";
  return `<img src="./assets/ingredients/${file}" alt="${escapeHtml(rawName || text)}" loading="lazy" />`;
}

function openRecipeSheet(recipeId) {
  const recipe = getAllRecipes().find((r) => r.id === recipeId);
  if (!recipe) return;
  modalRecipeState = {
    recipeId,
    servings: 1,
    activeTab: "ingredients",
    stepIdx: 0,
    showTip: false,
    timerLeft: recipe.steps[0].timerSec,
    timerRunning: false,
    animateLayers: true
  };
  renderRecipeSheet();
  modalRecipeState.animateLayers = false;
}

function renderRecipeSheet() {
  const recipe = getAllRecipes().find((r) => r.id === modalRecipeState.recipeId);
  if (!recipe) return;
  const st = recipe.steps[modalRecipeState.stepIdx];
  const s = modalRecipeState.servings;
  const totalCost = recipe.costPerServing * s;
  const totalKcal = recipe.kcal * s;
  const mins = Math.floor(modalRecipeState.timerLeft / 60);
  const secs = String(modalRecipeState.timerLeft % 60).padStart(2, "0");

  openSheet(
    `
    <div class="rc-hero-banner" style="background:${recipe.gradient};">
      <div>
        <span class="price-pill">${recipe.prepMins} min · ${recipe.protein}g protein</span>
        <h3 style="margin:8px 0 2px; font-size:1.18rem; font-weight:800;">${escapeHtml(recipe.title)}</h3>
        <span style="font-size:0.74rem; font-weight:700; opacity:0.8;">${escapeHtml(recipe.plainTag)}</span>
      </div>
      <div style="display:flex; flex-direction:column; align-items:flex-end; gap:8px;">
        <button class="pill-btn" id="recipe-close-btn" type="button" style="background:rgba(255,255,255,0.86); padding:4px 10px;">✕</button>
        <img src="${escapeHtml(getRecipePhotoUrl(recipe))}" alt="${escapeHtml(recipe.title)}" style="width:74px; height:74px; border-radius:18px; object-fit:cover; box-shadow:0 8px 18px rgba(0,0,0,0.18);" />
      </div>
    </div>

    <!-- Numbered Matcha Pill Tabs (Dribbble Recipe Card style) -->
    <div class="rc-pill-tabs" role="tablist">
      ${[
        ["ingredients", "1. Ingredients"],
        ["steps", "2. Cook Steps"],
        ["calories", "3. Macros & Fuel"],
        ["tips", "4. Tips"]
      ]
        .map(
          ([tid, lbl]) => `
        <button class="rc-pill-tab ${modalRecipeState.activeTab === tid ? "is-active" : ""}" data-rc-tab="${tid}" type="button">${lbl}</button>`
        )
        .join("")}
    </div>

    ${
      modalRecipeState.activeTab === "ingredients"
        ? `
      <div class="bento-card" style="padding:14px;">
        <div class="rc-ing-header">
          <span class="card-kicker" style="margin:0;">Ingredients</span>
          <div class="serves-stepper">
            <span>SERVES</span>
            <button class="serves-btn" id="serves-minus-btn" type="button">−</button>
            <strong style="font-size:0.88rem; color:var(--ink); min-width:14px; text-align:center;">${s}</strong>
            <button class="serves-btn" id="serves-plus-btn" type="button">+</button>
          </div>
        </div>

        <div class="qc-ing-grid">
          ${recipe.layers
            .map((ly) => {
              const isNonVegItem = /chicken|fish|prawn|salmon|keema|mutton|meat|egg/i.test(`${ly.name} ${ly.detail}`);
              return `
            <div class="qc-ing-card">
              <div>
                <div class="qc-ing-img-box">
                  <span class="qc-diet-dot ${isNonVegItem ? "is-nonveg" : ""}" title="${isNonVegItem ? "Non-Veg / Egg" : "Veg"}"></span>
                  ${getIngredientImg(ly.name + " " + ly.detail, recipe.isWeb, ly.name)}
                  <span class="qc-pack-tag">${s}× portion</span>
                </div>
                <strong class="qc-ing-title" style="margin-top:6px;">${escapeHtml(ly.name)}</strong>
                <span class="qc-ing-sub">${escapeHtml(ly.detail)}</span>
              </div>
            </div>`;
            })
            .join("")}
        </div>

        <div class="rc-cal-card">
          <svg width="74" height="74" viewBox="0 0 74 74" aria-hidden="true">
            <circle cx="37" cy="37" r="30" fill="none" stroke="var(--card-soft)" stroke-width="7"/>
            <circle cx="37" cy="37" r="30" fill="none" stroke="var(--matcha)" stroke-width="7" stroke-linecap="round" stroke-dasharray="188.5" stroke-dashoffset="54" transform="rotate(-90 37 37)"/>
            <text x="37" y="40" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">${totalKcal} kcal</text>
          </svg>
          <div class="rc-dot-legend">
            <div class="rc-dot-row"><span class="rc-dot-lbl"><span class="rc-dot" style="background:var(--matcha);"></span>Protein</span><strong>${recipe.protein * s}g</strong></div>
            <div class="rc-dot-row"><span class="rc-dot-lbl"><span class="rc-dot" style="background:var(--lavender);"></span>Fiber</span><strong>${recipe.fiber * s}g</strong></div>
            <div class="rc-dot-row"><span class="rc-dot-lbl"><span class="rc-dot" style="background:var(--terracotta);"></span>Prep Time</span><strong>${recipe.prepMins} min</strong></div>
          </div>
        </div>
      </div>
      <button class="pill-btn is-primary" id="jump-cook-steps-btn" type="button" style="width:100%; margin-top:10px;">🍳 Let's Cook</button>`
        : modalRecipeState.activeTab === "steps"
        ? `
      <div style="display:flex; justify-content:space-between; align-items:center; margin:4px 0 8px;">
        <span style="font-size:0.74rem; font-weight:800; text-transform:uppercase; color:var(--ink-muted);">
          Short Step ${modalRecipeState.stepIdx + 1} of ${recipe.steps.length}
        </span>
        <span class="flame-badge">${escapeHtml(st.flame)}</span>
      </div>

      <div class="story-progress" style="grid-template-columns:repeat(${recipe.steps.length}, 1fr);">
        ${recipe.steps
          .map(
            (_, i) => `<div class="story-seg ${i < modalRecipeState.stepIdx ? "is-done" : i === modalRecipeState.stepIdx ? "is-current" : ""}"></div>`
          )
          .join("")}
      </div>

      <div class="story-step-card">
        <div class="pro-step-top">
          <span class="pro-step-num">STEP 0${modalRecipeState.stepIdx + 1}</span>
          <span class="micro-badge">${escapeHtml(st.flame)}</span>
        </div>
        <div class="pro-qty-chip">
          ${escapeHtml(st.qty)} ${s > 1 ? `(×${s} portions)` : ""}
        </div>
        <p style="margin:0 0 14px; font-size:1.02rem; font-weight:700; line-height:1.42;">${escapeHtml(st.line)}</p>

        <div style="display:flex; justify-content:flex-start; gap:7px; flex-wrap:wrap;">
          <button class="pill-btn ${modalRecipeState.timerRunning ? "is-terracotta" : "is-primary"}" id="step-timer-btn" type="button">
            ${modalRecipeState.timerRunning ? `Pause ${mins}:${secs}` : `Timer ${mins}:${secs}`}
          </button>
          <button class="pill-btn is-soft" id="step-read-aloud-btn" type="button">Bell Cue</button>
          <button class="pill-btn" id="step-tip-btn" type="button">Tip</button>
        </div>

        ${
          modalRecipeState.showTip
            ? `<div style="margin-top:10px; padding:8px 10px; border-radius:12px; background:var(--card-bg); font-size:0.76rem; color:var(--ink-muted);">${escapeHtml(st.tip)}</div>`
            : ""
        }
      </div>

      <div style="display:flex; gap:8px; margin-top:12px;">
        <button class="pill-btn is-soft" id="prev-step-btn" type="button" ${modalRecipeState.stepIdx === 0 ? "disabled style='opacity:0.45'" : ""}>← Back</button>
        ${
          modalRecipeState.stepIdx < recipe.steps.length - 1
            ? `<button class="pill-btn is-primary" id="next-step-btn" type="button" style="flex:1;">Next Step →</button>`
            : `<button class="pill-btn is-primary" id="finish-cook-btn" type="button" style="flex:1;">Cooked &amp; Log Meal</button>`
        }
        <button class="pill-btn is-soft" id="share-recipe-circle-btn" type="button">Share</button>
      </div>`
        : modalRecipeState.activeTab === "calories"
        ? `
      <div class="bento-card">
        <div class="craving-morph-box" style="margin-bottom:12px;">
          <div style="font-size:0.78rem; line-height:1.35;">
            <strong>Craving Rescue:</strong> Replaces ${escapeHtml(String(recipe.replaces || "").replace(/\s*\([^)]*₹[^)]*\)/g, "").trim())}
          </div>
          <span class="micro-badge is-terra">${recipe.prepMins} min</span>
        </div>
        <div class="rc-cal-card" style="margin-top:0;">
          <svg width="82" height="82" viewBox="0 0 74 74" aria-hidden="true">
            <circle cx="37" cy="37" r="30" fill="none" stroke="var(--card-soft)" stroke-width="7"/>
            <circle cx="37" cy="37" r="30" fill="none" stroke="var(--matcha)" stroke-width="7" stroke-linecap="round" stroke-dasharray="188.5" stroke-dashoffset="48" transform="rotate(-90 37 37)"/>
            <text x="37" y="40" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">${totalKcal} kcal</text>
          </svg>
          <div class="rc-dot-legend">
            <div class="rc-dot-row"><span class="rc-dot-lbl"><span class="rc-dot" style="background:var(--matcha);"></span>Protein</span><strong>${recipe.protein * s}g</strong></div>
            <div class="rc-dot-row"><span class="rc-dot-lbl"><span class="rc-dot" style="background:var(--lavender);"></span>Fiber</span><strong>${recipe.fiber * s}g</strong></div>
            <div class="rc-dot-row"><span class="rc-dot-lbl"><span class="rc-dot" style="background:var(--terracotta);"></span>Prep Time</span><strong>${recipe.prepMins} min</strong></div>
          </div>
        </div>
      </div>`
        : `
      <div class="bento-card stack-12">
        <div>
          <strong style="display:block; font-size:0.86rem; color:var(--matcha); margin-bottom:4px;">Hair &amp; Body Benefit</strong>
          <p style="margin:0; font-size:0.8rem; line-height:1.45; color:var(--ink-muted);">${escapeHtml(recipe.hairNote)}</p>
        </div>
        <div>
          <strong style="display:block; font-size:0.86rem; margin-bottom:4px;">Quick Prep Notes</strong>
          ${recipe.steps.map((step, i) => `<p style="margin:0 0 5px; font-size:0.78rem; color:var(--ink-muted);"><strong>Step ${i + 1}:</strong> ${escapeHtml(step.tip)}</p>`).join("")}
        </div>
      </div>`
    }
    `,
    (panel) => {
      panel.querySelector("#recipe-close-btn").onclick = closeSheet;
      panel.querySelectorAll("[data-rc-tab]").forEach((btn) => {
        btn.onclick = () => {
          modalRecipeState.activeTab = btn.dataset.rcTab;
          playChime("tap");
          renderRecipeSheet();
        };
      });

      const minusBtn = panel.querySelector("#serves-minus-btn");
      const plusBtn = panel.querySelector("#serves-plus-btn");
      if (minusBtn) {
        minusBtn.onclick = () => {
          if (modalRecipeState.servings > 1) {
            modalRecipeState.servings -= 1;
            renderRecipeSheet();
          }
        };
      }
      if (plusBtn) {
        plusBtn.onclick = () => {
          if (modalRecipeState.servings < 6) {
            modalRecipeState.servings += 1;
            renderRecipeSheet();
          }
        };
      }

      const jumpSteps = panel.querySelector("#jump-cook-steps-btn");
      if (jumpSteps) {
        jumpSteps.onclick = () => {
          modalRecipeState.activeTab = "steps";
          playChime("tap");
          renderRecipeSheet();
        };
      }

      panel.querySelectorAll("[data-qc-add]").forEach((btn) => {
        btn.onclick = () => {
          const idx = btn.dataset.qcAdd;
          if (!modalRecipeState.basket) modalRecipeState.basket = {};
          modalRecipeState.basket[idx] = 1;
          playChime("tap");
          renderRecipeSheet();
        };
      });
      panel.querySelectorAll("[data-qc-plus]").forEach((btn) => {
        btn.onclick = () => {
          const idx = btn.dataset.qcPlus;
          modalRecipeState.basket[idx] = (modalRecipeState.basket[idx] || 0) + 1;
          playChime("tap");
          renderRecipeSheet();
        };
      });
      panel.querySelectorAll("[data-qc-minus]").forEach((btn) => {
        btn.onclick = () => {
          const idx = btn.dataset.qcMinus;
          const next = (modalRecipeState.basket[idx] || 0) - 1;
          if (next <= 0) delete modalRecipeState.basket[idx];
          else modalRecipeState.basket[idx] = next;
          playChime("tap");
          renderRecipeSheet();
        };
      });
      panel.querySelectorAll("[data-qc-pick-item]").forEach((btn) => {
        btn.onclick = () => {
          modalRecipeState.qcCursor = Number(btn.dataset.qcPickItem) || 0;
          renderRecipeSheet();
        };
      });
      panel.querySelectorAll("[data-qc-store]").forEach((btn) => {
        btn.onclick = () => {
          const q = encodeURIComponent(btn.dataset.qcQ || recipe.title);
          const store = btn.dataset.qcStore;
          const urls = {
            blinkit: `https://blinkit.com/s/?q=${q}`,
            zepto: `https://www.zeptonow.com/search?query=${q}`,
            instamart: `https://www.swiggy.com/instamart/search?custom_back=true&query=${q}`
          };
          window.open(urls[store], "_blank", "noopener");
          const entries = Object.entries(modalRecipeState.basket || {}).filter(([, qty]) => qty > 0);
          if (entries.length > 1) {
            modalRecipeState.qcCursor = ((modalRecipeState.qcCursor || 0) + 1) % entries.length;
            renderRecipeSheet();
          }
        };
      });
      const copyListBtn = panel.querySelector("#qc-copy-list-btn");
      if (copyListBtn) {
        copyListBtn.onclick = () => {
          const lines = Object.entries(modalRecipeState.basket || {})
            .filter(([, q]) => q > 0)
            .map(([idx, q]) => {
              const ly = recipe.layers[Number(idx)];
              return ly ? `${q}x ${ly.name} (${ly.detail})` : "";
            })
            .filter(Boolean);
          const text = `RozFit Kitchen Basket (${recipe.title}):\n` + lines.join("\n");
          if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(() => {});
          showToast("Copied grocery list!");
        };
      }

      const tipBtn = panel.querySelector("#step-tip-btn");
      if (tipBtn) {
        tipBtn.onclick = () => {
          modalRecipeState.showTip = !modalRecipeState.showTip;
          renderRecipeSheet();
        };
      }

      const readAloudBtn = panel.querySelector("#step-read-aloud-btn");
      if (readAloudBtn) {
        readAloudBtn.onclick = () => {
          playBowlBell(432);
          showToast(`Step ${modalRecipeState.stepIdx + 1}: ${st.qty}`);
        };
      }

      const timerBtn = panel.querySelector("#step-timer-btn");
      if (timerBtn) {
        timerBtn.onclick = () => {
          if (modalRecipeState.timerRunning) {
            clearInterval(recipeTimerInterval);
            modalRecipeState.timerRunning = false;
            renderRecipeSheet();
          } else {
            modalRecipeState.timerRunning = true;
            clearInterval(recipeTimerInterval);
            recipeTimerInterval = setInterval(() => {
              if (modalRecipeState.timerLeft > 1) {
                modalRecipeState.timerLeft -= 1;
                const btn = document.getElementById("step-timer-btn");
                if (btn) {
                  const m = Math.floor(modalRecipeState.timerLeft / 60);
                  const sec = String(modalRecipeState.timerLeft % 60).padStart(2, "0");
                  btn.textContent = `⏱️ Pause ${m}:${sec}`;
                }
              } else {
                clearInterval(recipeTimerInterval);
                modalRecipeState.timerRunning = false;
                modalRecipeState.timerLeft = 0;
                playChime("timer");
                burstParticles();
                showToast("Step timer finished!");
                renderRecipeSheet();
              }
            }, 1000);
            renderRecipeSheet();
          }
        };
      }

      const prevBtn = panel.querySelector("#prev-step-btn");
      if (prevBtn) {
        prevBtn.onclick = () => {
          if (modalRecipeState.stepIdx > 0) {
            clearInterval(recipeTimerInterval);
            modalRecipeState.stepIdx -= 1;
            modalRecipeState.showTip = false;
            modalRecipeState.timerRunning = false;
            modalRecipeState.timerLeft = recipe.steps[modalRecipeState.stepIdx].timerSec;
            renderRecipeSheet();
          }
        };
      }

      const nextBtn = panel.querySelector("#next-step-btn");
      if (nextBtn) {
        nextBtn.onclick = () => {
          clearInterval(recipeTimerInterval);
          modalRecipeState.stepIdx += 1;
          modalRecipeState.showTip = false;
          modalRecipeState.timerRunning = false;
          modalRecipeState.timerLeft = recipe.steps[modalRecipeState.stepIdx].timerSec;
          playChime("tap");
          renderRecipeSheet();
        };
      }

      const finishBtn = panel.querySelector("#finish-cook-btn");
      if (finishBtn) {
        finishBtn.onclick = () => {
          const p = getProfile();
          const newMeal = {
            id: "meal_" + Date.now(),
            title: recipe.title,
            kcal: recipe.kcal,
            protein: recipe.protein,
            carbs: recipe.carbs || 30,
            fiber: recipe.fiber,
            time: "Just cooked",
            home: true,
            tag: "Home Kitchen"
          };
          p.mealsToday.push(newMeal);
          if (authState.user) insertMealLogToDb(authState.user.id, newMeal).catch(() => {});
          saveState();
          playChime("success");
          burstParticles();
          closeSheet();
          setTab("today");
          showToast(`Logged ${recipe.title}!`);
        };
      }

      const shareBtn = panel.querySelector("#share-recipe-circle-btn");
      if (shareBtn) {
        shareBtn.onclick = () => {
          postToCircle(
            "budget30",
            `Just prepared ${recipe.title} in ${recipe.prepMins} mins! ${recipe.hairNote}`,
            `${recipe.emoji} Chef Recipe`
          );
          burstParticles();
          showToast("Shared recipe to Ghar Ka Khana circle!");
        };
      }
    }
  );
}

function openExerciseGuideSheet(exerciseId) {
  const p = getProfile();
  const tier = state.parentPreview ? "senior" : getAgeTier(p.age);
  const dailyList = getDailyExercises(p, tier, p.movePlan || {}).list || [];
  const fallbackList = WORKOUT_CATALOG[tier].plans[p.equipment] || [];
  const ex = dailyList.find((item) => item.id === exerciseId) || fallbackList.find((item) => item.id === exerciseId);
  if (!ex) return;

  const activeName = state.swappedExercises[`${p.id}_${ex.id}`] || ex.name;
  const charGender = p.gender === "female" ? "female" : "male";
  const exMode = resolveExerciseMode(ex.anim, activeName);
  const useStudioVideo = exMode === "squat";
  const videoSrc = `./assets/workouts/${charGender}/studio.mp4`;
  let setTimerSec = 40;
  let timerId = null;

  openSheet(
    `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:12px;">
      <div>
        <span class="card-kicker">${charGender === "female" ? "FEMALE STUDIO TRAINER" : "MALE STUDIO TRAINER"} · ${escapeHtml(ex.target)}</span>
        <h3 style="margin:2px 0 0; font-family:var(--font-serif); font-size:1.5rem; font-weight:400;">${escapeHtml(activeName)}</h3>
      </div>
      <button class="pill-btn is-soft" id="ex-guide-close" type="button">Done</button>
    </div>

    <div class="ex-demo-stage" style="background:#ebe8e0;">
      <div class="ex-stage-hud-top">
        <span class="micro-badge" style="background:rgba(20,23,20,0.72); color:#f5f3ec; border:1px solid rgba(255,255,255,0.18);">${useStudioVideo ? "STUDIO VIDEO" : "SUNLIT 3D STUDIO · DRAG 360°"}</span>
        <span class="micro-badge" id="ex-3d-phase" style="background:#5bb98c; color:#111411;">${useStudioVideo ? "SQUAT FORM" : "REP 1 · LOADING"}</span>
      </div>
      ${
        useStudioVideo
          ? `<video id="ex-studio-video" class="ex-3d-video" src="${videoSrc}" autoplay loop muted playsinline></video>`
          : `<div id="ex-3d-webgl" class="ex-3d-webgl" aria-label="Interactive 3D Character"></div>
             <div id="ex-3d-loading" class="ex-3d-loading" style="background:rgba(235,232,224,0.86); color:#1a1c19;"><span id="ex-3d-load-txt">Loading Sunlit Studio Trainer...</span></div>
             <canvas id="ex-3d-canvas" class="ex-3d-canvas hidden" aria-label="3D Exercise Form Animation"></canvas>`
      }
      <div class="ex-stage-hud-bottom">
        <div class="ex-speed-group" role="group" aria-label="Playback speed">
          <button type="button" class="ex-hud-btn" id="ex-3d-pause">❚❚</button>
          <button type="button" class="ex-hud-btn" data-ex-speed="0.5">0.5×</button>
          <button type="button" class="ex-hud-btn is-on" data-ex-speed="1">1×</button>
          <button type="button" class="ex-hud-btn" data-ex-speed="1.5">1.5×</button>
        </div>
        <span class="micro-badge" style="background:rgba(20,23,20,0.72); color:#f5f3ec; border:1px solid rgba(255,255,255,0.18);">${escapeHtml(ex.reps)}</span>
      </div>
    </div>

    <div class="bento-card" style="padding:14px; margin-bottom:12px;">
      <div class="card-kicker" style="margin-bottom:6px;">Trainer Form Cues</div>
      <p style="margin:0 0 6px; font-size:0.78rem; color:var(--ink-muted);">1. Brace your core and keep your spine neutral before starting.</p>
      <p style="margin:0 0 6px; font-size:0.78rem; color:var(--ink-muted);">2. Lower with a controlled 2–3 second tempo; exhale as you drive up.</p>
      <p style="margin:0; font-size:0.78rem; color:var(--ink-muted);">3. Stop any rep if you feel sharp joint pain — use Swap for a gentler alternative.</p>
    </div>

    <div style="display:flex; gap:8px;">
      <button class="pill-btn is-soft" id="ex-set-timer-btn" type="button" style="flex:1;">Start 40s Set Timer</button>
      <button class="pill-btn is-primary" id="ex-guide-done-btn" type="button" style="flex:1;">Mark Exercise Done</button>
    </div>
    `,
    (panel) => {
      const videoEl = panel.querySelector("#ex-studio-video");
      const phaseEl = panel.querySelector("#ex-3d-phase");
      const webglEl = panel.querySelector("#ex-3d-webgl");
      const loadEl = panel.querySelector("#ex-3d-loading");
      const loadTxt = panel.querySelector("#ex-3d-load-txt");
      const canvasEl = panel.querySelector("#ex-3d-canvas");
      const pauseBtn = panel.querySelector("#ex-3d-pause");
      let stageCtrl = null;

      if (useStudioVideo && videoEl) {
        videoEl.play().catch(() => {});
      } else {
        const startFallbackCanvas = () => {
          if (loadEl) loadEl.classList.add("hidden");
          if (webglEl) webglEl.classList.add("hidden");
          if (canvasEl) canvasEl.classList.remove("hidden");
          stageCtrl = startExercise3DStage(canvasEl, {
            animType: ex.anim,
            name: activeName,
            gender: charGender,
            onTick: ({ repCount, phaseLabel }) => {
              if (phaseEl) phaseEl.textContent = `REP ${repCount} · ${phaseLabel}`;
            },
          });
        };

        import("./exercise3d_fbx.js?v=50")
          .then(({ startMixamo3DStage }) => {
            stageCtrl = startMixamo3DStage(webglEl, {
              mode: exMode,
              gender: charGender,
              onProgress: (pct) => {
                if (loadTxt) loadTxt.textContent = `Loading Sunlit Studio Trainer… ${pct}%`;
              },
              onReady: () => {
                if (loadEl) loadEl.classList.add("hidden");
              },
              onError: () => {
                startFallbackCanvas();
              },
              onTick: ({ repCount, phaseLabel }) => {
                if (phaseEl) phaseEl.textContent = `REP ${repCount} · ${phaseLabel}`;
              },
            });
          })
          .catch(() => {
            startFallbackCanvas();
          });
      }

      if (pauseBtn) {
        pauseBtn.onclick = () => {
          if (videoEl) {
            if (videoEl.paused) {
              videoEl.play().catch(() => {});
              pauseBtn.textContent = "❚❚";
            } else {
              videoEl.pause();
              pauseBtn.textContent = "▶";
            }
          } else if (stageCtrl) {
            const isPaused = stageCtrl.togglePause();
            pauseBtn.textContent = isPaused ? "▶" : "❚❚";
          }
        };
      }
      panel.querySelectorAll("[data-ex-speed]").forEach((sBtn) => {
        sBtn.onclick = () => {
          panel.querySelectorAll("[data-ex-speed]").forEach((b) => b.classList.remove("is-on"));
          sBtn.classList.add("is-on");
          const spd = Number(sBtn.dataset.exSpeed) || 1;
          if (videoEl) videoEl.playbackRate = spd;
          if (stageCtrl) stageCtrl.setSpeed(spd);
        };
      });
      const cleanup = () => {
        if (timerId) clearInterval(timerId);
        if (videoEl) videoEl.pause();
        if (stageCtrl) stageCtrl.stop();
        closeSheet();
      };
      panel.querySelector("#ex-guide-close").onclick = cleanup;
      const tBtn = panel.querySelector("#ex-set-timer-btn");
      tBtn.onclick = () => {
        if (timerId) {
          clearInterval(timerId);
          timerId = null;
          tBtn.textContent = `Resume (${setTimerSec}s)`;
          return;
        }
        timerId = setInterval(() => {
          setTimerSec -= 1;
          if (setTimerSec <= 0) {
            clearInterval(timerId);
            timerId = null;
            setTimerSec = 40;
            tBtn.textContent = "Set Complete! Restart 40s";
            playChime("success");
          } else {
            tBtn.textContent = `Pause (${setTimerSec}s)`;
          }
        }, 1000);
        tBtn.textContent = `Pause (${setTimerSec}s)`;
      };
      panel.querySelector("#ex-guide-done-btn").onclick = () => {
        const dayKey = `${p.id}_${getTodayKey()}`;
        if (!state.completedExercises[dayKey]) state.completedExercises[dayKey] = {};
        state.completedExercises[dayKey][ex.id] = true;
        saveState();
        playChime("success");
        cleanup();
        render();
        showToast(`${activeName} marked done!`);
      };
    }
  );
}

function openSwapSheet(exerciseId) {
  const p = getProfile();
  const tier = state.parentPreview ? "senior" : getAgeTier(p.age);
  const dailyList = getDailyExercises(p, tier, p.movePlan || {}).list || [];
  const fallbackList = WORKOUT_CATALOG[tier].plans[p.equipment] || [];
  const ex = dailyList.find((item) => item.id === exerciseId) || fallbackList.find((item) => item.id === exerciseId);
  if (!ex) return;

  openSheet(
    `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <h3 style="margin:0; font-size:1.1rem; font-weight:800;">Swap "${escapeHtml(ex.name)}"</h3>
      <button class="pill-btn is-soft" id="swap-close-btn" type="button">✕</button>
    </div>
    <p class="sub-copy" style="margin-bottom:12px;">Machine busy, knee sore, or feels too tough today? Pick any comfortable alternative:</p>
    <div class="stack-12" style="gap:8px;">
      ${[ex.name, ...ex.swaps]
        .map(
          (alt, idx) => `
        <button class="exercise-card" data-pick-alt="${escapeHtml(alt)}" type="button" style="text-align:left;">
          <div class="exercise-anim-box">${idx === 0 ? "★" : "⇄"}</div>
          <div>
            <strong style="display:block; font-size:0.9rem;">${escapeHtml(alt)}</strong>
            <span style="font-size:0.74rem; color:var(--ink-muted);">${idx === 0 ? "Original move" : "Gentle / quick equivalent"}</span>
          </div>
        </button>`
        )
        .join("")}
    </div>
    `,
    (panel) => {
      panel.querySelector("#swap-close-btn").onclick = closeSheet;
      panel.querySelectorAll("[data-pick-alt]").forEach((btn) => {
        btn.onclick = () => {
          state.swappedExercises[`${p.id}_${ex.id}`] = btn.dataset.pickAlt;
          saveState();
          playChime("tap");
          closeSheet();
          render();
          showToast(`Swapped to ${btn.dataset.pickAlt}`);
        };
      });
    }
  );
}

function openMoveSurveySheet() {
  const p = getProfile();
  const mp = p.movePlan;
  let step = 1;
  const draft = {
    goals: Array.isArray(mp.goals) && mp.goals.length ? [...mp.goals] : ["Fat Loss & Lean Waist"],
    goal: mp.goal || "lose_weight",
    weightKg: Number(p.weightKg || 65),
    targetWeightKg: Number(p.targetWeightKg || Math.max(45, (p.weightKg || 65) - 4)),
    focusAreas: Array.isArray(mp.focusAreas) && mp.focusAreas.length ? [...mp.focusAreas] : ["Full Body"],
    fitnessLevel: mp.fitnessLevel || (p.age >= 50 ? "gentle" : "moderate"),
    jointCare: mp.jointCare || (p.age >= 50 ? "knee_safe" : "none"),
    daysPerWeek: mp.daysPerWeek || 5,
    minsPerDay: mp.minsPerDay || 30,
    equipment: p.equipment || "mat"
  };

  const renderStepHtml = () => {
    const pct = Math.round((step / 5) * 100);
    let body = "";
    if (step === 1) {
      const goalOptions = [
        ["Fat Loss & Lean Waist", "Calorie burn + waist & visceral fat reduction"],
        ["Toning & Definition", "Lean sculpted arms, back & core"],
        ["Strength & Muscle", "Progressive resistance & protein focus"],
        ["Stamina & Heart Health", "Endurance, VO2 & daily energy"],
        ["Mobility & Joint Care", "Pain-free knees, hips & spine"],
        ["Posture & Core Stability", "Desk-posture fix & deep core"]
      ];
      body = `
        <h4 style="margin:0 0 4px; font-size:0.96rem;">1. What are your goals?</h4>
        <p class="sub-copy" style="margin:0 0 10px;">Select all that apply.</p>
        <div class="stack-12" style="gap:7px; margin-bottom:12px;">
          ${goalOptions
            .map(([title, sub]) => {
              const active = draft.goals.includes(title);
              return `
            <button type="button" class="exercise-card" data-survey-goal="${escapeHtml(title)}" style="text-align:left; width:100%; padding:11px 14px; ${active ? "border-color:var(--matcha); background:var(--matcha-soft);" : ""}">
              <div style="flex:1;">
                <strong style="display:block; font-size:0.86rem;">${escapeHtml(title)}</strong>
                <span style="font-size:0.72rem; color:var(--ink-muted);">${escapeHtml(sub)}</span>
              </div>
              <span style="font-weight:800; color:var(--matcha);">${active ? "✓" : ""}</span>
            </button>`;
            })
            .join("")}
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          <div>
            <label style="display:block; font-size:0.74rem; font-weight:700; margin-bottom:4px;">Current Weight (kg)</label>
            <input type="number" id="survey-cur-w" min="35" max="180" value="${draft.weightKg}" style="width:100%; padding:8px 10px; border-radius:12px; border:1px solid var(--border); font-family:inherit; font-weight:700;" />
          </div>
          <div>
            <label style="display:block; font-size:0.74rem; font-weight:700; margin-bottom:4px;">Ideal Target (kg)</label>
            <input type="number" id="survey-tgt-w" min="35" max="160" value="${draft.targetWeightKg}" style="width:100%; padding:8px 10px; border-radius:12px; border:1px solid var(--border); font-family:inherit; font-weight:700;" />
          </div>
        </div>
      `;
    } else if (step === 2) {
      const areas = ["Full Body", "Belly & Core", "Arms & Shoulders", "Legs & Glutes", "Back & Posture"];
      body = `
        <h4 style="margin:0 0 6px; font-size:0.96rem;">2. Which areas do you want to focus on?</h4>
        <p class="sub-copy" style="margin:0 0 12px;">Pick one or more target zones for your plan.</p>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          ${areas
            .map((area) => {
              const active = draft.focusAreas.includes(area);
              return `<button type="button" class="filter-pill ${active ? "is-active" : ""}" data-survey-area="${escapeHtml(area)}" style="padding:10px 14px; font-size:0.84rem;">${active ? "✓ " : ""}${escapeHtml(area)}</button>`;
            })
            .join("")}
        </div>
      `;
    } else if (step === 3) {
      body = `
        <h4 style="margin:0 0 6px; font-size:0.96rem;">3. Current fitness level & joint comfort</h4>
        <p class="sub-copy" style="margin:0 0 10px;">So your Day 1 feels challenging but never overwhelming.</p>
        <div class="stack-12" style="gap:8px; margin-bottom:12px;">
          ${[
            ["beginner", "🌱 Beginner — Restarting or new to workouts"],
            ["moderate", "⚡ Moderate — Move 2–3x a week already"],
            ["active", "🔥 Active — Ready for intense fat-burn sets"],
            ["gentle", "🕊️ Gentle / 50+ — Steady pace, zero impact"]
          ]
            .map(
              ([val, label]) => `
            <button type="button" class="pill-btn ${draft.fitnessLevel === val ? "is-primary" : "is-soft"}" data-survey-level="${val}" style="width:100%; justify-content:flex-start; text-align:left; padding:10px 12px;">
              ${label}
            </button>`
            )
            .join("")}
        </div>
        <div style="font-size:0.74rem; font-weight:700; color:var(--ink-muted); margin-bottom:6px;">Any joint care needed?</div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${[
            ["none", "No Issues"],
            ["knee_safe", "🦵 Knee-Safe"],
            ["back_safe", "🧘 Lower-Back Safe"]
          ]
            .map(
              ([val, label]) => `
            <button type="button" class="filter-pill ${draft.jointCare === val ? "is-active" : ""}" data-survey-joint="${val}">${label}</button>`
            )
            .join("")}
        </div>
      `;
    } else if (step === 4) {
      body = `
        <h4 style="margin:0 0 6px; font-size:0.96rem;">4. Your weekly schedule</h4>
        <p class="sub-copy" style="margin:0 0 12px;">Pick days you can realistically stick to (you can always adjust if you miss one!).</p>
        <div style="font-size:0.76rem; font-weight:700; margin-bottom:6px;">Workout days per week:</div>
        <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; margin-bottom:14px;">
          ${[3, 4, 5, 6]
            .map(
              (d) => `
            <button type="button" class="pill-btn ${draft.daysPerWeek === d ? "is-primary" : "is-soft"}" data-survey-days="${d}" style="justify-content:center;">${d} days</button>`
            )
            .join("")}
        </div>
        <div style="font-size:0.76rem; font-weight:700; margin-bottom:6px;">Time per session (or let Trainer decide):</div>
        <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:6px;">
          <button type="button" class="pill-btn ${draft.trainerAutoTime ? "is-primary" : "is-soft"}" data-survey-mins="auto" style="justify-content:center; padding:8px 4px; font-size:0.68rem;">Trainer</button>
          ${[20, 30, 45, 60]
            .map(
              (m) => `
            <button type="button" class="pill-btn ${!draft.trainerAutoTime && draft.minsPerDay === m ? "is-primary" : "is-soft"}" data-survey-mins="${m}" style="justify-content:center;">${m}m</button>`
            )
            .join("")}
        </div>
      `;
    } else {
      body = `
        <h4 style="margin:0 0 6px; font-size:0.96rem;">5. Where will you work out?</h4>
        <p class="sub-copy" style="margin:0 0 12px;">We'll pick exercises matching your exact setup.</p>
        <div class="stack-12" style="gap:8px;">
          ${[
            ["mat", "🧘 Home Workout (No Equipment)", "Bodyweight fat-burn & core"],
            ["cardio", "🏃 Cardio & Walking", "Brisk walk, stairs & stamina"],
            ["dumbbells", "🏋️ Dumbbells at Home", "Toning & strength circuits"],
            ["gym", "🏢 Full Gym", "Machines, cables & free weights"]
          ]
            .map(
              ([eq, title, sub]) => `
            <button type="button" class="exercise-card" data-survey-equip="${eq}" style="text-align:left; width:100%; ${draft.equipment === eq ? "border-color:var(--matcha); background:var(--matcha-soft);" : ""}">
              <div style="flex:1;">
                <strong style="display:block; font-size:0.88rem;">${title}</strong>
                <span style="font-size:0.74rem; color:var(--ink-muted);">${sub}</span>
              </div>
              <span style="font-weight:800; color:var(--matcha);">${draft.equipment === eq ? "✓" : ""}</span>
            </button>`
            )
            .join("")}
        </div>
      `;
    }

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <span class="micro-badge is-lime">Personal Plan Survey · Step ${step} of 5</span>
        <button class="pill-btn is-soft" id="survey-close-btn" type="button">✕</button>
      </div>
      <div style="height:6px; border-radius:999px; background:var(--oat-deep); overflow:hidden; margin-bottom:14px;">
        <div style="height:100%; width:${pct}%; background:var(--matcha); transition:width 0.25s ease;"></div>
      </div>
      <div>${body}</div>
      <div style="display:flex; gap:8px; margin-top:16px;">
        ${step > 1 ? `<button class="pill-btn is-soft" id="survey-prev-btn" type="button" style="flex:1;">← Back</button>` : ""}
        <button class="pill-btn is-primary" id="survey-next-btn" type="button" style="flex:2;">
          ${step < 5 ? "Continue →" : "✨ Build My Personal Plan"}
        </button>
      </div>
    `;
  };

  const renderModal = (panel) => {
    panel.innerHTML = renderStepHtml();
    panel.querySelector("#survey-close-btn").onclick = closeSheet;
    const prevBtn = panel.querySelector("#survey-prev-btn");
    if (prevBtn) {
      prevBtn.onclick = () => {
        step = Math.max(1, step - 1);
        renderModal(panel);
      };
    }

    panel.querySelectorAll("[data-survey-goal]").forEach((btn) => {
      btn.onclick = () => {
        const g = btn.dataset.surveyGoal;
        if (draft.goals.includes(g)) {
          if (draft.goals.length > 1) draft.goals = draft.goals.filter((x) => x !== g);
        } else {
          draft.goals.push(g);
        }
        draft.goal = draft.goals.some((x) => x.includes("Fat Loss"))
          ? "lose_weight"
          : draft.goals.some((x) => x.includes("Strength"))
          ? "build_strength"
          : draft.goals.some((x) => x.includes("Toning"))
          ? "tone_lean"
          : "stay_active";
        renderModal(panel);
      };
    });
    const curWInput = panel.querySelector("#survey-cur-w");
    if (curWInput) curWInput.oninput = (e) => { draft.weightKg = Number(e.target.value) || 65; };
    const tgtWInput = panel.querySelector("#survey-tgt-w");
    if (tgtWInput) tgtWInput.oninput = (e) => { draft.targetWeightKg = Number(e.target.value) || 60; };

    panel.querySelectorAll("[data-survey-area]").forEach((btn) => {
      btn.onclick = () => {
        const a = btn.dataset.surveyArea;
        if (draft.focusAreas.includes(a)) {
          if (draft.focusAreas.length > 1) draft.focusAreas = draft.focusAreas.filter((x) => x !== a);
        } else {
          draft.focusAreas.push(a);
        }
        renderModal(panel);
      };
    });

    panel.querySelectorAll("[data-survey-level]").forEach((btn) => {
      btn.onclick = () => {
        draft.fitnessLevel = btn.dataset.surveyLevel;
        renderModal(panel);
      };
    });
    panel.querySelectorAll("[data-survey-joint]").forEach((btn) => {
      btn.onclick = () => {
        draft.jointCare = btn.dataset.surveyJoint;
        renderModal(panel);
      };
    });
    panel.querySelectorAll("[data-survey-days]").forEach((btn) => {
      btn.onclick = () => {
        draft.daysPerWeek = Number(btn.dataset.surveyDays);
        renderModal(panel);
      };
    });
    panel.querySelectorAll("[data-survey-mins]").forEach((btn) => {
      btn.onclick = () => {
        if (btn.dataset.surveyMins === "auto") {
          draft.trainerAutoTime = true;
          draft.minsPerDay = p.age >= 50 ? 25 : 40;
        } else {
          draft.trainerAutoTime = false;
          draft.minsPerDay = Number(btn.dataset.surveyMins);
        }
        renderModal(panel);
      };
    });
    panel.querySelectorAll("[data-survey-equip]").forEach((btn) => {
      btn.onclick = () => {
        draft.equipment = btn.dataset.surveyEquip;
        renderModal(panel);
      };
    });

    panel.querySelector("#survey-next-btn").onclick = () => {
      if (step < 5) {
        step += 1;
        playChime("tap");
        renderModal(panel);
        return;
      }
      // Save personalized plan
      p.weightKg = draft.weightKg;
      p.targetWeightKg = draft.targetWeightKg;
      p.goalMode = draft.goal === "lose_weight" || draft.goal === "tone_lean" ? "loss" : "maintain";
      p.equipment = draft.equipment;
      p.dailyBudgetKcal =
        draft.goal === "lose_weight"
          ? Math.max(1350, Math.round(draft.weightKg * 24))
          : Math.max(1650, Math.round(draft.weightKg * 28));
      p.proteinTargetG = Math.max(55, Math.round(draft.weightKg * (draft.goal === "build_strength" ? 1.4 : 1.1)));
      p.movePlan = {
        surveyDone: true,
        goals: draft.goals,
        goal: draft.goal,
        todayFocus: "auto",
        focusAreas: draft.focusAreas,
        fitnessLevel: draft.fitnessLevel,
        daysPerWeek: draft.daysPerWeek,
        minsPerDay: draft.minsPerDay,
        trainerAutoTime: Boolean(draft.trainerAutoTime),
        jointCare: draft.jointCare,
        weekSchedule: buildWeekSchedule(draft.daysPerWeek),
        catchUpMode: null,
        missedCount: 0,
        lastAdjustedNote: ""
      };
      saveState();
      playChime("success");
      burstParticles();
      closeSheet();
      render();
      showToast("Your personalized weight-loss & workout plan is ready!");
    };
  };

  openSheet("", (panel) => {
    renderModal(panel);
  });
}

function openMissedPlanSheet() {
  const p = getProfile();
  const mp = p.movePlan;
  let missedDaysInput = 1;

  const renderMissed = (panel) => {
    panel.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <h3 style="margin:0; font-size:1.05rem; font-weight:800;">Missed a Workout? Let's Adapt</h3>
        <button class="pill-btn is-soft" id="missed-close-btn" type="button">✕</button>
      </div>
      <p class="sub-copy" style="margin:0 0 12px;">Zero guilt! Consistency beats perfection. Tell us how many days you missed and pick an easy adjustment:</p>

      <div style="font-size:0.74rem; font-weight:700; color:var(--ink-muted); margin-bottom:6px;">How many days did you miss?</div>
      <div style="display:flex; gap:8px; margin-bottom:14px;">
        ${[
          [1, "Missed Today (1d)"],
          [2, "Missed 2–3 Days"],
          [4, "Busy Week (4+ d)"]
        ]
          .map(
            ([cnt, lbl]) => `
          <button type="button" class="filter-pill ${missedDaysInput === cnt ? "is-active" : ""}" data-missed-cnt="${cnt}">${lbl}</button>`
          )
          .join("")}
      </div>

      <div class="stack-12" style="gap:8px;">
        <button type="button" class="exercise-card" data-adapt-mode="shifted" style="text-align:left; width:100%;">
          <div class="exercise-anim-box">📅</div>
          <div>
            <strong style="display:block; font-size:0.9rem;">Shift Schedule Forward (+1 Day)</strong>
            <span style="font-size:0.74rem; color:var(--ink-muted);">Marks missed day gently and moves your remaining workouts forward — no double sessions.</span>
          </div>
        </button>

        <button type="button" class="exercise-card" data-adapt-mode="quick_10" style="text-align:left; width:100%;">
          <div class="exercise-anim-box">⚡</div>
          <div>
            <strong style="display:block; font-size:0.9rem;">10-Min Quick Catch-Up Today</strong>
            <span style="font-size:0.74rem; color:var(--ink-muted);">Shortens today's moves to 2 brisk sets each so you still burn fat and keep momentum.</span>
          </div>
        </button>

        <button type="button" class="exercise-card" data-adapt-mode="recovery" style="text-align:left; width:100%;">
          <div class="exercise-anim-box">🌿</div>
          <div>
            <strong style="display:block; font-size:0.9rem;">Easy Recovery & Walk Swap</strong>
            <span style="font-size:0.74rem; color:var(--ink-muted);">Switches today to low-impact mobility + 15-min walk so you ease back in safely.</span>
          </div>
        </button>
      </div>
    `;

    panel.querySelector("#missed-close-btn").onclick = closeSheet;
    panel.querySelectorAll("[data-missed-cnt]").forEach((btn) => {
      btn.onclick = () => {
        missedDaysInput = Number(btn.dataset.missedCnt);
        renderMissed(panel);
      };
    });

    panel.querySelectorAll("[data-adapt-mode]").forEach((btn) => {
      btn.onclick = () => {
        const mode = btn.dataset.adaptMode;
        mp.missedCount = (mp.missedCount || 0) + missedDaysInput;
        mp.catchUpMode = mode;

        // Update weekSchedule cleanly
        const sched = Array.isArray(mp.weekSchedule) ? mp.weekSchedule : buildWeekSchedule(mp.daysPerWeek);
        const todayIdx = sched.findIndex((d) => d.status === "today");
        if (mode === "shifted") {
          if (todayIdx !== -1) {
            sched[todayIdx].status = "missed";
            if (todayIdx + 1 < sched.length) {
              sched[todayIdx + 1].status = "today";
            }
          }
          mp.lastAdjustedNote = `Shifted your week forward after ${missedDaysInput} missed day(s) — zero double workouts!`;
        } else if (mode === "quick_10") {
          mp.lastAdjustedNote = `⚡ 10-Min Quick Catch-Up active: trimmed to 2 brisk sets per move to keep your streak alive.`;
        } else {
          mp.lastAdjustedNote = `🌿 Easy Recovery Swap active: gentle pace + 15-min walk recommended today.`;
        }
        mp.weekSchedule = sched;
        saveState();
        playChime("success");
        closeSheet();
        render();
        showToast("Plan adjusted smoothly!");
      };
    });
  };

  openSheet("", (panel) => {
    renderMissed(panel);
  });
}

function renderClueWheelSvg(day, total = 28) {
  const angleDeg = ((day - 1) / total) * 360 - 90;
  const rad = (angleDeg * Math.PI) / 180;
  const cx = 64;
  const cy = 64;
  const r = 50;
  const dotX = (cx + r * Math.cos(rad)).toFixed(1);
  const dotY = (cy + r * Math.sin(rad)).toFixed(1);
  const circ = 2 * Math.PI * r; // ~314.16
  const seg = (days) => ((days / total) * circ).toFixed(1);
  const off = (startDay) => (-((startDay - 1) / total) * circ).toFixed(1);

  const phaseName =
    day <= 5 ? "Menstrual" : day <= 11 ? "Follicular" : day <= 16 ? "Fertile" : "Luteal";
  const daysUntil = day <= 5 ? "Active flow" : `Period in ${total - day + 1}d`;

  return `
    <svg width="128" height="128" viewBox="0 0 128 128" aria-label="Cycle wheel Day ${day}">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--card-soft)" stroke-width="11" />
      <!-- Menstrual (1-5) -->
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#E07A4D" stroke-width="11" stroke-dasharray="${seg(5)} ${circ}" stroke-dashoffset="${off(1)}" transform="rotate(-90 ${cx} ${cy})" />
      <!-- Follicular (6-11) -->
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#3B7A57" stroke-width="11" stroke-dasharray="${seg(6)} ${circ}" stroke-dashoffset="${off(6)}" transform="rotate(-90 ${cx} ${cy})" />
      <!-- Fertile (12-16) -->
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#0D9488" stroke-width="11" stroke-dasharray="${seg(5)} ${circ}" stroke-dashoffset="${off(12)}" transform="rotate(-90 ${cx} ${cy})" />
      <!-- Luteal (17-28) -->
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#8B7CF6" stroke-width="11" stroke-dasharray="${seg(12)} ${circ}" stroke-dashoffset="${off(17)}" transform="rotate(-90 ${cx} ${cy})" />
      <!-- Current Day Marker -->
      <circle cx="${dotX}" cy="${dotY}" r="7" fill="#ffffff" stroke="#1b1917" stroke-width="3" />
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="16" font-weight="800" fill="currentColor">Day ${day}</text>
      <text x="${cx}" y="${cy + 12}" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--ink-muted)">${phaseName}</text>
      <text x="${cx}" y="${cy + 24}" text-anchor="middle" font-size="8.5" font-weight="600" fill="var(--terracotta)">${daysUntil}</text>
    </svg>
  `;
}

function openWellnessSheet() {
  const p = getProfile();
  const activeVoice = pickCalmVoice();
  const voices = (window.speechSynthesis?.getVoices?.() || []).slice(0, 12);
  if (!Array.isArray(p.cycleSymptoms)) p.cycleSymptoms = ["Craving Sweet"];
  const day = p.cycleDay || 14;
  const total = p.cycleLength || 28;
  const clueAdvice =
    day <= 5
      ? "Focus on warm iron-rich ghar khana, gentle stretching & hydration."
      : day <= 16
      ? "Peak energy & strength window — great days for progressive workouts!"
      : "Pre-period days: slightly higher appetite is completely normal — stay hydrated and keep meals nourishing.";

  openSheet(
    `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <h3 style="margin:0; font-size:1.12rem; font-weight:800;">Mind, Voice &amp; Cycle Care</h3>
      <button class="pill-btn is-soft" id="well-close-btn" type="button">Done</button>
    </div>

    <div class="bento-card" style="margin-bottom:12px; text-align:center;">
      <strong style="display:block; font-size:0.88rem;">1-Minute Voice Meditation &amp; Reset</strong>
      <span style="display:block; font-size:0.71rem; color:var(--ink-muted); margin-top:2px;">Active Voice: ${escapeHtml(activeVoice?.name || "Device Default")}</span>
      <div class="breathe-orb" id="breathe-orb">Tap Start</div>
      <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
        <button class="pill-btn is-primary" id="start-breathe-btn" type="button">🌬️ Bowl Chimes</button>
        <button class="pill-btn is-soft" id="voice-meditate-btn" type="button">🎙️ Voice Guide</button>
        <button class="pill-btn is-soft" id="well-open-music-btn" type="button">🎵 Music</button>
        <button class="pill-btn" id="stop-meditate-btn" type="button">⏹ Stop</button>
      </div>
      <select class="select-input" id="voice-select-picker" style="font-size:0.76rem; padding:7px 10px;">
        <option value="">Auto (Best Natural Voice)</option>
        ${(cachedVoices.filter((v) => v.lang.startsWith("en") || v.name.toLowerCase().includes("riko")))
          .slice(0, 20)
          .map((v) => `<option value="${escapeHtml(v.name)}" ${state.preferredVoiceName === v.name ? "selected" : ""}>${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`)
          .join("")}
      </select>
    </div>

    <div class="bento-card" style="margin-bottom:12px;">
      <strong style="display:block; font-size:0.88rem; margin-bottom:8px;">Today's Mood &amp; Sleep Check-In</strong>
      <div class="filter-scroll">
        ${["Calm", "Focused", "Energized", "Tired", "Craving Sweet"]
          .map(
            (md) => `<button class="filter-pill ${p.mood === md ? "is-active" : ""}" data-set-mood="${md}" type="button">${md}</button>`
          )
          .join("")}
      </div>
      <div style="display:flex; justify-content:space-between; font-size:0.76rem; font-weight:700; margin-top:8px;">
        <span>Last Night Sleep</span>
        <span>${p.sleepHours} hrs</span>
      </div>
      <input type="range" id="sleep-slider" min="4.5" max="9.5" step="0.5" value="${p.sleepHours}" style="width:100%; accent-color:var(--matcha); margin-top:4px;" />
    </div>

    ${
      p.gender === "female" && !p.menopauseMode && p.age < 47
        ? `
      <!-- Clue-Inspired Cycle & Symptom Tracker -->
      <div class="bento-card" style="margin-bottom:10px;">
        <div class="card-head">
          <span class="card-kicker" style="color:var(--terracotta);">🌸 Cycle &amp; Body Tracker</span>
          <button class="pill-btn is-terracotta" id="log-period-day1-btn" type="button" style="padding:4px 10px; font-size:0.7rem;">+ Period Started</button>
        </div>

        <div style="display:flex; align-items:center; gap:14px; margin-bottom:10px;">
          <div style="flex-shrink:0;">${renderClueWheelSvg(day, total)}</div>
          <div style="flex:1; min-width:0;">
            <div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:6px;">
              <span class="micro-badge is-terra">Period</span>
              <span class="micro-badge">Follicular</span>
              <span class="micro-badge is-lav">Luteal</span>
            </div>
            <p style="margin:0; font-size:0.76rem; line-height:1.4; color:var(--ink-muted);">${escapeHtml(clueAdvice)}</p>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; font-size:0.74rem; font-weight:700; margin-bottom:4px;">
          <span>Cycle Day</span>
          <span>Day ${day} of ${total}</span>
        </div>
        <input type="range" id="cycle-day-slider" min="1" max="28" step="1" value="${day}" style="width:100%; accent-color:var(--terracotta); margin-bottom:10px;" />

        <strong style="display:block; font-size:0.76rem; margin-bottom:6px;">Log Today's Signals:</strong>
        <div class="filter-wrap">
          ${["Light Flow", "Medium Flow", "Heavy Flow", "Cramps", "Bloating", "Headache", "High Energy", "Sensitive", "Craving Sweet"]
            .map(
              (sym) => `<button class="filter-pill ${p.cycleSymptoms.includes(sym) ? "is-active" : ""}" data-toggle-sym="${sym}" type="button" style="padding:5px 10px; font-size:0.72rem;">${sym}</button>`
            )
            .join("")}
        </div>
      </div>`
        : ""
    }
    `,
    (panel) => {
      panel.querySelector("#well-close-btn").onclick = closeSheet;
      const vPicker = panel.querySelector("#voice-select-picker");
      if (vPicker) {
        vPicker.onchange = (e) => {
          state.preferredVoiceName = e.target.value;
          saveState();
          speakText("Inhale slowly... hold gently.", { rate: 0.88, pitch: 1.0, volume: 0.88 });
          showToast(e.target.value ? `Voice: ${e.target.value}` : "Voice: Auto");
        };
      }
      panel.querySelectorAll("[data-set-mood]").forEach((btn) => {
        btn.onclick = () => {
          p.mood = btn.dataset.setMood;
          p.stress = p.mood === "Tired" || p.mood === "Craving Sweet" ? "Medium" : "Low";
          saveState();
          playChime("tap");
          openWellnessSheet();
          render();
        };
      });
      panel.querySelector("#sleep-slider").oninput = (e) => {
        p.sleepHours = Number(e.target.value);
        saveState();
        render();
      };
      const cycleSlider = panel.querySelector("#cycle-day-slider");
      if (cycleSlider) {
        cycleSlider.oninput = (e) => {
          p.cycleDay = Number(e.target.value);
          saveState();
          render();
          openWellnessSheet();
        };
      }
      const pDay1 = panel.querySelector("#log-period-day1-btn");
      if (pDay1) {
        pDay1.onclick = () => {
          p.cycleDay = 1;
          saveState();
          playChime("tap");
          render();
          openWellnessSheet();
          showToast("Logged Cycle Day 1");
        };
      }
      panel.querySelectorAll("[data-toggle-sym]").forEach((btn) => {
        btn.onclick = () => {
          const sym = btn.dataset.toggleSym;
          const idx = p.cycleSymptoms.indexOf(sym);
          if (idx >= 0) p.cycleSymptoms.splice(idx, 1);
          else p.cycleSymptoms.push(sym);
          saveState();
          playChime("tap");
          openWellnessSheet();
        };
      });

      const stopMeditation = () => {
        meditationActive = false;
        clearInterval(breatheInterval);
        clearTimeout(meditationTimer);
        stopSpeech();
        const orb = panel.querySelector("#breathe-orb");
        if (orb) {
          orb.textContent = "Tap Start";
          orb.style.transform = "scale(1)";
        }
      };

      const runTimedBreath = (withVoice) => {
        stopMeditation();
        meditationActive = true;
        const orb = panel.querySelector("#breathe-orb");
        const steps = [
          { label: "Inhale", sec: 4, scale: "scale(1.2)", voice: "Inhale slowly... for four seconds." },
          { label: "Hold", sec: 4, scale: "scale(1.2)", voice: "Hold... gently." },
          { label: "Exhale", sec: 6, scale: "scale(0.9)", voice: "Now exhale slowly... let it go." }
        ];
        let sIdx = 0;

        const runPhase = () => {
          if (!meditationActive || !document.getElementById("breathe-orb")) return;
          const cur = steps[sIdx];
          let left = cur.sec;
          if (orb) {
            orb.style.transition = `transform ${cur.sec}s ease-in-out`;
            orb.style.transform = cur.scale;
            orb.textContent = `${cur.label} · ${left}s`;
          }
          playBowlBell(sIdx === 0 ? 432 : sIdx === 1 ? 396 : 342);
          if (withVoice) speakText(cur.voice, { rate: 0.88, pitch: 1.0, volume: 0.88 });

          clearInterval(breatheInterval);
          breatheInterval = setInterval(() => {
            if (!meditationActive) { clearInterval(breatheInterval); return; }
            left -= 1;
            const liveOrb = document.getElementById("breathe-orb");
            if (liveOrb && left > 0) liveOrb.textContent = `${cur.label} · ${left}s`;
          }, 1000);

          meditationTimer = setTimeout(() => {
            clearInterval(breatheInterval);
            sIdx = (sIdx + 1) % steps.length;
            runPhase();
          }, cur.sec * 1000);
        };

        if (withVoice) {
          if (orb) orb.textContent = "Relax...";
          playBowlBell(396);
          speakText("Close your eyes gently... and relax your shoulders.", { rate: 0.88, pitch: 1.0, volume: 0.88 });
          meditationTimer = setTimeout(runPhase, 4200);
        } else {
          runPhase();
        }
      };

      panel.querySelector("#start-breathe-btn").onclick = () => {
        runTimedBreath(false);
        showToast("Singing bowl breathwork started");
      };
      panel.querySelector("#voice-meditate-btn").onclick = () => {
        runTimedBreath(false);
        playBowlBell(432);
        showToast("432Hz resonant bowl session started");
      };
      panel.querySelector("#stop-meditate-btn").onclick = () => {
        stopMeditation();
        showToast("Meditation paused");
      };
      panel.querySelector("#well-open-music-btn").onclick = openMusicSheet;
    }
  );
}

// =====================================================================
// AI PHOTO SCANNER (Calls /api/analyze-meal -> Gemini or Demo Mode)
// =====================================================================
async function analyzeMealNow(presetId = null) {
  const p = getProfile();
  snapState.analyzing = true;
  render();

  let chosenPreset = MEAL_SCAN_PRESETS.find((x) => x.id === presetId) || null;
  if (!chosenPreset) {
    const h = (snapState.hint || "").toLowerCase();
    if (snapState.mode === "label" || h.includes("biscuit") || h.includes("packet")) {
      chosenPreset = MEAL_SCAN_PRESETS.find((x) => x.id === "label");
    } else if (h.includes("dosa") || h.includes("idli") || h.includes("sambar")) {
      chosenPreset = MEAL_SCAN_PRESETS.find((x) => x.id === "dosa");
    } else if (h.includes("biryani") || h.includes("chicken") || h.includes("paneer")) {
      chosenPreset = MEAL_SCAN_PRESETS.find((x) => x.id === "biryani");
    } else {
      chosenPreset = MEAL_SCAN_PRESETS[0];
    }
  }

  // Try Python backend Gemini Vision route if image uploaded
  if (snapState.imageDataUrl && !presetId) {
    try {
      const resp = await fetch("/api/analyze-meal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: snapState.imageDataUrl.split(",")[1],
          mimeType: snapState.mimeType,
          hint: snapState.hint,
          mode: snapState.mode,
          age: p.age,
          diet: p.diet
        })
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.mode === "gemini" && data.result) {
          snapState.analyzing = false;
          snapState.apiSource = "Gemini 4 Vision";
          snapState.homeStyle = Boolean(data.result.homeStyle ?? true);
          snapState.result = {
            ...data.result,
            items: (data.result.items || []).map((it) => ({ ...it, mult: 1 }))
          };
          playChime("success");
          render();
          return;
        }
      }
    } catch {
      // Fall back cleanly to Smart Demo Scanner when opened statically
    }
  }

  setTimeout(() => {
    snapState.analyzing = false;
    snapState.apiSource = "Smart Demo Mode";
    snapState.homeStyle = chosenPreset.homeStyle;
    snapState.extraGhee = false;
    snapState.eatenPct = 100;
    snapState.result = {
      ...clone(chosenPreset),
      items: chosenPreset.items.map((it) => ({ ...it, mult: 1 }))
    };
    playChime("success");
    render();
  }, 850);
}

function runBodyCheckIn() {
  const p = getProfile();
  snapState.analyzing = true;
  render();
  setTimeout(() => {
    snapState.analyzing = false;
    const isSenior = p.age >= 50;
    snapState.bodyAnalysis = {
      frameLabel: isSenior
        ? `${p.name} · 50+ Balanced Strength & Bone Posture`
        : `${p.name} · ${p.bodyType}`,
      summary: isSenior
        ? "Posture looks upright! Protecting thigh & upper-back strength will keep stairs, energy, and joint comfort effortless."
        : "Solid natural frame! Keeping daily protein steady and avoiding harsh crash cuts will tone muscle while keeping hair thick.",
      foodFocus: isSenior
        ? `Aim for ~${Math.round(p.proteinTargetG / 3)}g protein per meal (dal + curd + paneer/eggs) & calcium-rich ragi.`
        : `Fill ${p.proteinTargetG}g strength fuel daily with clean home swaps + plenty of fiber.`,
      moveFocus: isSenior
        ? "Chair Sit-to-Stand, Wall Push-Ups & comfortable 5,500 steps."
        : "3 progressive strength sessions/week + 8,000 daily steps."
    };
    if (!state.bodyCheckins[p.id]) state.bodyCheckins[p.id] = [];
    state.bodyCheckins[p.id].push({ date: new Date().toLocaleDateString() });
    saveState();
    playChime("success");
    render();
  }, 750);
}

// =====================================================================
// 3D MOTION-SITE TILT PHYSICS FOR RECIPE CARDS
// =====================================================================
function bind3DCardPhysics(root) {
  if (getProfile().calmMode) return;
  root.querySelectorAll(".recipe-3d-card").forEach((card) => {
    const isAtelier = card.classList.contains("atelier-hero-card");
    const maxTiltX = isAtelier ? 4 : 9;
    const maxTiltY = isAtelier ? 5 : 11;
    card.onpointermove = (e) => {
      if (card.closest(".recipe-3d-wrap")?.classList.contains("is-flipped")) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const rx = (0.5 - py) * maxTiltX;
      const ry = (px - 0.5) * maxTiltY;
      card.style.transform = `${isAtelier ? "perspective(1000px) " : ""}rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      card.style.setProperty("--gx", `${Math.round(px * 100)}%`);
      card.style.setProperty("--gy", `${Math.round(py * 100)}%`);
    };
    card.onpointerleave = () => {
      card.style.transform = isAtelier ? "perspective(1000px) rotateX(0deg) rotateY(0deg)" : "rotateX(0deg) rotateY(0deg)";
    };
  });
}

// =====================================================================
// MAIN RENDER & EVENT WIRING
// =====================================================================
function renderAuthScreen() {
  const isOtpStep = authState.emailStep === "verify_otp";
  return `
    <div class="view-enter stack-12" style="padding:12px 0 28px;">
      <section class="bento-card" style="padding:22px; background:linear-gradient(155deg, var(--surface) 0%, var(--matcha-soft) 100%);">
        <span class="micro-badge is-lime" style="margin-bottom:10px; display:inline-block;">ROZFIT · LIVE CLOUD EDITION</span>
        <h2 style="margin:0 0 6px; font-family:var(--font-serif); font-size:2rem; font-weight:400; line-height:1.08;">
          Daily Health, <span style="font-style:italic; color:var(--matcha);">Personalized</span>
        </h2>
        <p class="sub-copy" style="margin:0 0 18px;">
          Sign in with your email to sync your meals, 100+ real recipes, workout plan, and health circles across every device.
        </p>

        ${
          authState.authError
            ? `<div style="background:#fbeae5; color:#a93226; padding:10px 12px; border-radius:12px; font-size:0.78rem; font-weight:700; margin-bottom:12px;">${escapeHtml(authState.authError)}</div>`
            : ""
        }

        ${
          !isOtpStep
            ? `
          <form id="auth-email-form" class="stack-12" style="gap:10px;">
            <div class="field-box">
              <label for="auth-email-input">Email Address</label>
              <input class="text-input" id="auth-email-input" type="email" required placeholder="you@example.com" value="${escapeHtml(authState.pendingEmail)}" />
            </div>
            <button class="pill-btn is-primary" type="submit" style="width:100%; justify-content:center; padding:12px;" ${authState.authBusy ? "disabled" : ""}>
              ${authState.authBusy ? "Sending OTP & Magic Link..." : "Continue with Email OTP →"}
            </button>
          </form>
          <p style="margin:10px 0 0; font-size:0.72rem; color:var(--ink-muted); text-align:center;">
            Passwordless sign-in: we'll send a 6-digit code and magic link to your inbox.
          </p>`
            : `
          <form id="auth-otp-form" class="stack-12" style="gap:10px;">
            <p style="margin:0; font-size:0.8rem; color:var(--ink);">
              We sent a verification code &amp; link to <strong>${escapeHtml(authState.pendingEmail)}</strong>.
            </p>
            <div class="field-box">
              <label for="auth-otp-input">Enter 6-Digit Email Code</label>
              <input class="text-input" id="auth-otp-input" type="text" inputmode="numeric" maxlength="8" required placeholder="123456" />
            </div>
            <button class="pill-btn is-primary" type="submit" style="width:100%; justify-content:center; padding:12px;" ${authState.authBusy ? "disabled" : ""}>
              ${authState.authBusy ? "Verifying..." : "Verify & Sign In ✓"}
            </button>
            <div style="display:flex; gap:8px;">
              <button class="pill-btn is-soft" id="auth-resend-btn" type="button" style="flex:1;">Resend Code</button>
              <button class="pill-btn is-soft" id="auth-change-email-btn" type="button" style="flex:1;">Change Email</button>
            </div>
          </form>`
        }
      </section>

      <section class="bento-card" style="padding:16px;">
        <div class="card-kicker" style="margin-bottom:8px;">What's Inside RozFit</div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; font-size:0.76rem; color:var(--ink-muted);">
          <div>🍲 <strong>${dbRecipes.length || "100+"} Real Recipes</strong></div>
          <div>📷 <strong>AI Plate Scanner</strong></div>
          <div>💪 <strong>Custom Move Plan</strong></div>
          <div>💊 <strong>Meds &amp; Cycle Sync</strong></div>
        </div>
      </section>
    </div>
  `;
}

function renderProfileSetupScreen() {
  const email = authState.user?.email || "";
  const guessName = email ? email.split("@")[0] : "";
  return `
    <div class="view-enter stack-12" style="padding:10px 0 28px;">
      <section class="bento-card" style="padding:20px;">
        <span class="micro-badge is-lime" style="margin-bottom:8px; display:inline-block;">STEP 1 OF 1 · YOUR PROFILE</span>
        <h2 style="margin:0 0 6px; font-family:var(--font-serif); font-size:1.7rem; font-weight:400;">Welcome to RozFit</h2>
        <p class="sub-copy" style="margin:0 0 14px;">Set up your personal profile so your calorie budget, recipes, and workouts fit you.</p>
        <form id="profile-setup-form" class="stack-12" style="gap:10px;">
          <div class="field-box"><label>Your Name</label><input class="text-input" name="name" required placeholder="e.g. Srishika" value="${escapeHtml(guessName)}" /></div>
          <div class="bento-grid-2">
            <div class="field-box"><label>Age</label><input class="text-input" name="age" type="number" min="13" max="100" value="25" required /></div>
            <div class="field-box"><label>Gender</label>
              <select class="select-input" name="gender">
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>
          </div>
          <div class="bento-grid-2">
            <div class="field-box"><label>Current Weight (kg)</label><input class="text-input" name="weight" type="number" min="35" max="180" value="65" required /></div>
            <div class="field-box"><label>Target Weight (kg)</label><input class="text-input" name="targetWeight" type="number" min="35" max="160" value="60" required /></div>
          </div>
          <div class="bento-grid-2">
            <div class="field-box"><label>Diet Preference</label>
              <select class="select-input" name="diet">
                <option value="veg">Veg</option>
                <option value="egg">Veg + Egg</option>
                <option value="nonveg">Non-Veg</option>
              </select>
            </div>
            <div class="field-box"><label>Workout Setup</label>
              <select class="select-input" name="equipment">
                <option value="mat">Home Workout</option>
                <option value="cardio">Cardio &amp; Walk</option>
                <option value="dumbbells">Dumbbells</option>
                <option value="gym">Full Gym</option>
              </select>
            </div>
          </div>
          <button class="pill-btn is-primary" type="submit" style="width:100%; justify-content:center; padding:12px;">
            Start My RozFit Journey →
          </button>
        </form>
      </section>
    </div>
  `;
}

function bindAuthEvents(main) {
  const emailForm = main.querySelector("#auth-email-form");
  if (emailForm) {
    emailForm.onsubmit = async (e) => {
      e.preventDefault();
      const email = main.querySelector("#auth-email-input")?.value.trim();
      if (!email) return;
      authState.pendingEmail = email;
      authState.authBusy = true;
      authState.authError = "";
      render();
      const { error } = await sendEmailOtp(email);
      authState.authBusy = false;
      if (error) {
        authState.authError = error.message || "Could not send login code.";
      } else {
        authState.emailStep = "verify_otp";
        showToast("Check your email for the 6-digit OTP or Magic Link!");
      }
      render();
    };
  }

  const otpForm = main.querySelector("#auth-otp-form");
  if (otpForm) {
    otpForm.onsubmit = async (e) => {
      e.preventDefault();
      const code = main.querySelector("#auth-otp-input")?.value.trim();
      if (!code) return;
      authState.authBusy = true;
      authState.authError = "";
      render();
      const { data, error } = await verifyEmailOtp(authState.pendingEmail, code);
      authState.authBusy = false;
      if (error) {
        authState.authError = error.message || "Invalid or expired code. Try again.";
        render();
        return;
      }
      if (data?.session) {
        await handleSignedInSession(data.session);
      }
    };
  }

  const resendBtn = main.querySelector("#auth-resend-btn");
  if (resendBtn) {
    resendBtn.onclick = async () => {
      authState.authBusy = true;
      render();
      const { error } = await sendEmailOtp(authState.pendingEmail);
      authState.authBusy = false;
      authState.authError = error ? error.message : "";
      if (!error) showToast("New OTP code sent!");
      render();
    };
  }

  const changeBtn = main.querySelector("#auth-change-email-btn");
  if (changeBtn) {
    changeBtn.onclick = () => {
      authState.emailStep = "enter_email";
      authState.authError = "";
      render();
    };
  }

  const setupForm = main.querySelector("#profile-setup-form");
  if (setupForm) {
    setupForm.onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(setupForm);
      const user = authState.user;
      if (!user) return;
      const name = String(fd.get("name") || "Member").trim();
      const age = Number(fd.get("age") || 25);
      const gender = String(fd.get("gender") || "female");
      const weightKg = Number(fd.get("weight") || 65);
      const targetWeightKg = Number(fd.get("targetWeight") || 60);
      const diet = String(fd.get("diet") || "veg");
      const equipment = String(fd.get("equipment") || "mat");
      const goalMode = targetWeightKg < weightKg ? "loss" : "maintain";
      const dailyBudgetKcal = goalMode === "loss" ? Math.max(1350, Math.round(weightKg * 24)) : Math.max(1650, Math.round(weightKg * 28));
      const proteinTargetG = Math.max(55, Math.round(weightKg * 1.1));

      const prof = ensureProfileDefaults({
        ...makeEmptyProfile(user.id, user.email),
        id: user.id,
        name,
        avatar: name.slice(0, 1).toUpperCase(),
        age,
        gender,
        weightKg,
        targetWeightKg,
        diet,
        equipment,
        goalMode,
        dailyBudgetKcal,
        proteinTargetG
      });
      try {
        await upsertMyProfileToDb(user.id, prof);
        state.profiles = [prof];
        state.activeProfileId = prof.id;
        authState.needsProfileSetup = false;
        playChime("success");
        burstParticles();
        showToast(`Welcome to RozFit, ${name}!`);
        await hydrateUserFromSupabase(user);
      } catch (err) {
        showToast(err.message || "Could not save profile");
      }
    };
  }
}

function render() {
  syncShellChrome();
  const main = document.getElementById("app-main");
  const dock = document.querySelector(".bottom-dock");
  const header = document.querySelector(".app-header");
  if (!main) return;

  if (!authState.ready) {
    if (dock) dock.classList.add("hidden");
    if (header) header.classList.add("hidden");
    main.innerHTML = `<div class="bento-card" style="margin-top:24px; text-align:center; padding:28px;"><strong>Loading RozFit...</strong><p class="sub-copy" style="margin:6px 0 0;">Connecting to live database &amp; recipes</p></div>`;
    return;
  }

  if (!authState.session) {
    if (dock) dock.classList.add("hidden");
    if (header) header.classList.add("hidden");
    main.innerHTML = renderAuthScreen();
    bindAuthEvents(main);
    return;
  }

  if (authState.needsProfileSetup) {
    if (dock) dock.classList.add("hidden");
    if (header) header.classList.add("hidden");
    main.innerHTML = renderProfileSetupScreen();
    bindAuthEvents(main);
    return;
  }

  if (dock) dock.classList.remove("hidden");
  if (header) header.classList.remove("hidden");

  if (state.tab === "today") main.innerHTML = renderToday();
  else if (state.tab === "kitchen") main.innerHTML = renderKitchen();
  else if (state.tab === "snap") main.innerHTML = renderSnap();
  else if (state.tab === "move") main.innerHTML = renderMove();
  else if (state.tab === "circles") main.innerHTML = renderCircles();

  bindViewEvents(main);
}

function bindViewEvents(main) {
  const p = getProfile();

  // TODAY bindings
  main.querySelectorAll("[data-story-prof]").forEach((btn) => {
    btn.onclick = () => switchProfile(btn.dataset.storyProf);
  });
  const storyCircles = main.querySelector("#story-to-circles");
  if (storyCircles) storyCircles.onclick = () => setTab("circles");

  const addProfBtn = main.querySelector("#today-add-prof-btn");
  if (addProfBtn) addProfBtn.onclick = openProfileSheet;

  const fillBtn = main.querySelector("#today-fill-gaps-btn");
  if (fillBtn) fillBtn.onclick = () => setTab("kitchen");

  const dietBtn = main.querySelector("#today-dietitian-btn");
  if (dietBtn) dietBtn.onclick = openDietitianSheet;

  const sciBtn = main.querySelector("#today-sci-targets-btn");
  if (sciBtn) sciBtn.onclick = openNutrientLimitsSheet;

  const unsafeBtn = main.querySelector("#unsafe-budget-alert-btn");
  if (unsafeBtn) {
    unsafeBtn.onclick = () => {
      const s = computeScientificTargets(p);
      openUnsafeCaloriePopup(p.dailyBudgetKcal, s);
    };
  }

  const todaySnapBtn = main.querySelector("#today-snap-btn");
  if (todaySnapBtn) todaySnapBtn.onclick = () => setTab("snap");

  const addMedBtn = main.querySelector("#add-med-btn");
  if (addMedBtn) addMedBtn.onclick = openAddMedSheet;

  main.querySelectorAll("[data-toggle-med]").forEach((btn) => {
    btn.onclick = () => {
      const med = (p.medicines || []).find((m) => m.id === btn.dataset.toggleMed);
      if (med) {
        med.taken = !med.taken;
        saveState();
        if (med.taken) playChime("success");
        render();
        showToast(med.taken ? `✓ Marked ${med.name} taken` : `Unchecked ${med.name}`);
      }
    };
  });

  main.querySelectorAll("[data-del-med]").forEach((btn) => {
    btn.onclick = () => {
      p.medicines = (p.medicines || []).filter((m) => m.id !== btn.dataset.delMed);
      saveState();
      render();
      showToast("Removed from schedule");
    };
  });

  main.querySelectorAll("#open-wellness-inline-btn").forEach((btn) => {
    btn.onclick = openWellnessSheet;
  });
  const dietInlineBtn = main.querySelector("#open-dietitian-inline-btn");
  if (dietInlineBtn) dietInlineBtn.onclick = openDietitianSheet;

  main.querySelectorAll("[data-set-water]").forEach((btn) => {
    btn.onclick = () => {
      const target = Number(btn.dataset.setWater);
      p.waterGlasses = p.waterGlasses === target ? target - 1 : target;
      saveState();
      playChime("tap");
      render();
    };
  });

  const waterBtn = main.querySelector("#add-water-btn");
  if (waterBtn) {
    waterBtn.onclick = () => {
      p.waterGlasses = Math.min(12, (p.waterGlasses || 0) + 1);
      saveState();
      playChime("tap");
      render();
      showToast(`💧 ${p.waterGlasses}/8 glasses today!`);
    };
  }

  const mindBtn = main.querySelector("#open-mind-btn");
  if (mindBtn) mindBtn.onclick = openWellnessSheet;

  const cycleBtn = main.querySelector("#open-cycle-hub-btn");
  if (cycleBtn) cycleBtn.onclick = openWellnessSheet;

  const sweetFixBtn = main.querySelector("#jump-sweet-fix-btn");
  if (sweetFixBtn) {
    sweetFixBtn.onclick = () => {
      state.kitchenFilter = "dessert";
      setTab("kitchen");
    };
  }

  const boneMoveBtn = main.querySelector("#jump-bone-move-btn");
  if (boneMoveBtn) boneMoveBtn.onclick = () => setTab("move");

  main.querySelectorAll("#edit-step-goal-btn, #edit-step-goal-btn-foot").forEach((btn) => {
    btn.onclick = () => {
      openSheet(
        `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <h3 style="margin:0; font-family:var(--font-serif); font-size:1.45rem; font-weight:400;">Daily Step Goal</h3>
          <button class="pill-btn is-soft" id="sg-close-btn" type="button">Done</button>
        </div>
        <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; margin-bottom:14px;">
          ${[5000, 8000, 10000, 12000]
            .map(
              (g) => `<button type="button" class="pill-btn ${p.stepsTarget === g ? "is-primary" : "is-soft"}" data-pick-sg="${g}">${g / 1000}k</button>`
            )
            .join("")}
        </div>
        <form id="sg-custom-form" style="display:flex; gap:8px;">
          <input type="number" name="goal" min="2000" max="30000" step="500" value="${p.stepsTarget}" class="text-input" style="flex:1;" />
          <button type="submit" class="pill-btn is-primary">Save</button>
        </form>
        `,
        (panel) => {
          panel.querySelector("#sg-close-btn").onclick = closeSheet;
          panel.querySelectorAll("[data-pick-sg]").forEach((b) => {
            b.onclick = () => {
              p.stepsTarget = Number(b.dataset.pickSg);
              saveState();
              playChime("tap");
              closeSheet();
              render();
              showToast(`Step goal set to ${p.stepsTarget.toLocaleString()}`);
            };
          });
          panel.querySelector("#sg-custom-form").onsubmit = (e) => {
            e.preventDefault();
            const val = Number(new FormData(e.target).get("goal")) || 8000;
            p.stepsTarget = Math.max(2000, Math.min(30000, val));
            saveState();
            playChime("tap");
            closeSheet();
            render();
            showToast(`Step goal set to ${p.stepsTarget.toLocaleString()}`);
          };
        }
      );
    };
  });

  main.querySelectorAll("[data-steps-period]").forEach((btn) => {
    btn.onclick = () => {
      stepsPeriod = btn.dataset.stepsPeriod;
      playChime("tap");
      render();
    };
  });

  main.querySelectorAll("[data-add-steps]").forEach((btn) => {
    btn.onclick = () => {
      const add = Number(btn.dataset.addSteps);
      p.stepsToday += add;
      saveState();
      playChime("success");
      burstParticles(["#7BD699", "#3B7A57"]);
      render();
      showToast(`+${add.toLocaleString()} steps added!`);
    };
  });

  const haversineKm = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const stopGpsWatch = () => {
    if (walkWatchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(walkWatchId);
      walkWatchId = null;
    }
  };

  const walkBtn = main.querySelector("#toggle-live-walk-btn");
  if (walkBtn) {
    walkBtn.onclick = () => {
      if (walkRunning) {
        clearInterval(walkInterval);
        stopGpsWatch();
        walkRunning = false;
        render();
      } else {
        walkRunning = true;
        if (navigator.geolocation) {
          try {
            walkWatchId = navigator.geolocation.watchPosition(
              (pos) => {
                const { latitude, longitude } = pos.coords;
                if (walkLastCoords) {
                  const deltaKm = haversineKm(walkLastCoords.lat, walkLastCoords.lon, latitude, longitude);
                  if (deltaKm > 0.002 && deltaKm < 0.5) {
                    walkDistanceKm += deltaKm;
                    const estSteps = Math.round(deltaKm * 1315);
                    walkSessionSteps += estSteps;
                    getProfile().stepsToday += estSteps;
                    saveState();
                  }
                }
                walkLastCoords = { lat: latitude, lon: longitude };
                const gpsEl = document.getElementById("strava-gps-status");
                if (gpsEl) gpsEl.textContent = "GPS Locked";
              },
              () => {
                const gpsEl = document.getElementById("strava-gps-status");
                if (gpsEl) gpsEl.textContent = "Stride Sensor";
              },
              { enableHighAccuracy: true, maximumAge: 3000 }
            );
          } catch {
            // fallback to stride timer
          }
        }
        walkInterval = setInterval(() => {
          walkSec += 1;
          if (!walkWatchId && walkSec % 2 === 0) {
            walkSessionSteps += 3;
            walkDistanceKm += 0.0022;
            getProfile().stepsToday += 3;
            saveState();
          }
          if (state.tab === "today") {
            const tEl = document.getElementById("strava-time");
            const dEl = document.getElementById("strava-dist");
            const pEl = document.getElementById("strava-pace");
            const sEl = document.getElementById("strava-steps");
            if (tEl) tEl.textContent = `${String(Math.floor(walkSec / 60)).padStart(2, "0")}:${String(walkSec % 60).padStart(2, "0")}`;
            if (dEl) dEl.textContent = `${walkDistanceKm.toFixed(2)} km`;
            if (pEl) pEl.textContent = walkDistanceKm > 0.02 ? `${Math.floor((walkSec / 60) / walkDistanceKm)}:${String(Math.round(((walkSec / 60) / walkDistanceKm % 1) * 60)).padStart(2, "0")}` : "--:--";
            if (sEl) sEl.textContent = `+${walkSessionSteps}`;
          }
        }, 1000);
        playChime("tap");
        render();
      }
    };
  }

  const finishWalkBtn = main.querySelector("#finish-live-walk-btn");
  if (finishWalkBtn) {
    finishWalkBtn.onclick = () => {
      clearInterval(walkInterval);
      stopGpsWatch();
      walkRunning = false;
      const savedDist = walkDistanceKm.toFixed(2);
      const savedSteps = walkSessionSteps;
      walkSec = 0;
      walkSessionSteps = 0;
      walkDistanceKm = 0;
      walkLastCoords = null;
      saveState();
      playChime("success");
      render();
      showToast(`Saved session: ${savedDist} km · +${savedSteps} steps`);
    };
  }

  const shareStepsBtn = main.querySelector("#share-steps-circle-btn");
  if (shareStepsBtn) {
    shareStepsBtn.onclick = () => {
      const targetCircle = p.age >= 50 ? "walk50" : "family";
      postToCircle(targetCircle, `Stepped out and hit ${p.stepsToday.toLocaleString()} steps today!`, `🚶 ${p.stepsToday.toLocaleString()} Steps`);
      burstParticles();
      showToast("Shared steps update to your Circle!");
    };
  }

  const quickLogJump = main.querySelector("#quick-log-jump");
  if (quickLogJump) quickLogJump.onclick = () => setTab("snap");

  main.querySelectorAll("[data-del-meal]").forEach((btn) => {
    btn.onclick = () => {
      p.mealsToday = p.mealsToday.filter((m) => m.id !== btn.dataset.delMeal);
      saveState();
      render();
    };
  });

  // KITCHEN bindings
  const kitchenSearch = main.querySelector("#kitchen-search-input");
  const bindRecipeButtons = (scope) => {
    scope.querySelectorAll("[data-open-recipe]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        openRecipeSheet(btn.dataset.openRecipe);
      };
    });
    scope.querySelectorAll("[data-open-recipe-card]").forEach((card) => {
      card.onclick = (e) => {
        if (e.target.closest("button, a, input")) return;
        openRecipeSheet(card.dataset.openRecipeCard);
      };
    });
    bind3DCardPhysics(scope);
  };
  bindRecipeButtons(main);

  if (kitchenSearch) {
    kitchenSearch.oninput = (e) => {
      recipeSearchQuery = e.target.value;
      const grid = main.querySelector("#kitchen-recipe-grid");
      if (grid) {
        grid.innerHTML = renderKitchenCardsHtml(getFilteredRecipes(p));
        bindRecipeButtons(grid);
      }
    };
  }

  const webSearchBtn = main.querySelector("#web-recipe-search-btn");
  if (webSearchBtn) {
    webSearchBtn.onclick = async () => {
      const q = (recipeSearchQuery || "chicken").trim();
      webSearching = true;
      render();
      try {
        const res = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(q)}`);
        const data = await res.json();
        const meals = (data.meals || []).slice(0, 6);
        if (meals.length > 0) {
          webRecipes = meals.map((m) => {
            const layers = [];
            for (let i = 1; i <= 6; i++) {
              const ing = m[`strIngredient${i}`]?.trim();
              const meas = m[`strMeasure${i}`]?.trim();
              if (ing) layers.push({ emoji: "🍽️", name: ing, detail: `${meas || ""} ${ing}`.trim() });
            }
            const rawSteps = (m.strInstructions || "")
              .split(/\r?\n|\.\s+/)
              .map((x) => x.trim())
              .filter((x) => x.length > 14)
              .slice(0, 4);
            return {
              id: "web_" + m.idMeal,
              isWeb: true,
              photoUrl: m.strMealThumb,
              title: m.strMeal,
              category: (m.strCategory || "").toLowerCase().includes("dessert") ? "dessert" : "main",
              diet: "nonveg",
              costPerServing: 45,
              prepMins: 20,
              kcal: 380,
              protein: 22,
              fiber: 5,
              emoji: "🌍",
              gradient: "linear-gradient(135deg, #eae4dc 0%, #d8cfc3 100%)",
              tags: ["global"],
              replaces: "Restaurant Takeout",
              plainTag: `🌍 ${m.strArea || "Global"} · ${m.strCategory || "Recipe"}`,
              hairNote: "Fresh home-prepared ingredients with controllable oil & portions.",
              layers: layers.slice(0, 5),
              steps: rawSteps.map((line, idx) => ({
                icon: String(idx + 1),
                flame: "Prep & Cook",
                timerSec: 180,
                qty: layers[idx]?.detail || "Follow measured ingredients",
                line,
                tip: "Use minimal oil and pair with a fresh side salad."
              }))
            };
          });
          showToast(`Found ${webRecipes.length} global recipes for "${q}"!`);
        } else {
          showToast(`No global web recipes found for "${q}"`);
        }
      } catch {
        showToast("Could not reach recipe web search right now");
      }
      webSearching = false;
      render();
    };
  }

  main.querySelectorAll("[data-kfilter]").forEach((btn) => {
    btn.onclick = () => {
      state.kitchenFilter = btn.dataset.kfilter;
      saveState();
      render();
    };
  });
  const dietToggle = main.querySelector("#toggle-diet-filter");
  if (dietToggle) {
    dietToggle.onclick = () => {
      state.kitchenDietOnly = !state.kitchenDietOnly;
      saveState();
      render();
    };
  }

  // SNAP bindings
  main.querySelectorAll("[data-snap-mode]").forEach((btn) => {
    btn.onclick = () => {
      snapState.mode = btn.dataset.snapMode;
      render();
    };
  });

  const hintInput = main.querySelector("#meal-hint-input");
  if (hintInput) {
    hintInput.oninput = (e) => {
      snapState.hint = e.target.value;
    };
  }

  const trigMeal = main.querySelector("#trigger-meal-upload");
  const fileMeal = main.querySelector("#meal-file-input");
  if (trigMeal && fileMeal) {
    trigMeal.onclick = () => fileMeal.click();
    fileMeal.onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      snapState.mimeType = file.type || "image/jpeg";
      const reader = new FileReader();
      reader.onload = () => {
        snapState.imageDataUrl = reader.result;
        analyzeMealNow();
      };
      reader.readAsDataURL(file);
    };
  }

  const runScanBtn = main.querySelector("#run-meal-scan-btn");
  if (runScanBtn) runScanBtn.onclick = () => analyzeMealNow();

  main.querySelectorAll("[data-demo-scan]").forEach((btn) => {
    btn.onclick = () => analyzeMealNow(btn.dataset.demoScan);
  });

  const modGhar = main.querySelector("#mod-ghar-btn");
  const modRest = main.querySelector("#mod-rest-btn");
  const modGhee = main.querySelector("#mod-ghee-btn");
  if (modGhar) modGhar.onclick = () => { snapState.homeStyle = true; render(); };
  if (modRest) modRest.onclick = () => { snapState.homeStyle = false; render(); };
  if (modGhee) modGhee.onclick = () => { snapState.extraGhee = !snapState.extraGhee; render(); };

  main.querySelectorAll("[data-item-step]").forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.itemStep);
      const delta = Number(btn.dataset.delta);
      const item = snapState.result?.items?.[idx];
      if (item) {
        item.mult = Math.max(0, Number(((item.mult ?? 1) + delta).toFixed(1)));
        render();
      }
    };
  });

  const eatenSlider = main.querySelector("#eaten-pct-slider");
  if (eatenSlider) {
    eatenSlider.oninput = (e) => {
      snapState.eatenPct = Number(e.target.value);
      render();
    };
  }

  const logMealHandler = (alsoShare) => {
    if (!snapState.result) return;
    const oilFactor = snapState.homeStyle ? 1 : 1.24;
    const pct = snapState.eatenPct / 100;
    let kcal = Math.round((snapState.extraGhee ? 45 : 0) * pct);
    let protein = 0;
    let carbs = 0;
    let fat = Math.round((snapState.extraGhee ? 5 : 0) * pct);
    let fiber = 0;
    snapState.result.items.forEach((it) => {
      const m = it.mult ?? 1;
      const itKcal = Math.round(it.kcal * m * oilFactor * pct);
      const itProt = Math.round(it.protein * m * pct);
      const itCarbs = it.carbs != null ? Math.round(it.carbs * m * pct) : Math.max(0, Math.round(((itKcal - itProt * 4) * 0.55) / 4));
      const itFat = it.fat != null ? Math.round(it.fat * m * oilFactor * pct) : Math.max(0, Math.round((itKcal - itProt * 4 - itCarbs * 4) / 9));
      kcal += itKcal;
      protein += itProt;
      carbs += itCarbs;
      fat += itFat;
      fiber += Math.round(it.fiber * m * pct);
    });
    const scannedMeal = {
      id: "scan_" + Date.now(),
      title: snapState.result.dishName + (snapState.eatenPct < 100 ? ` (${snapState.eatenPct}%)` : ""),
      kcal,
      protein,
      carbs,
      fat,
      fiber,
      time: "Scanned now",
      home: snapState.homeStyle,
      tag: snapState.homeStyle ? "Ghar Style" : "Outside Meal"
    };
    p.mealsToday.push(scannedMeal);
    if (authState.user) insertMealLogToDb(authState.user.id, scannedMeal).catch(() => {});
    saveState();
    if (alsoShare) {
      postToCircle("family", `Logged "${snapState.result.dishName}" (${protein}g strength fuel).`, "📷 Plate Check-In");
    }
    playChime("success");
    burstParticles();
    snapState.result = null;
    setTab("today");
    showToast(alsoShare ? "Logged & shared to Family Circle!" : "Meal logged to Today!");
  };

  const logScanBtn = main.querySelector("#log-scanned-meal-btn");
  if (logScanBtn) logScanBtn.onclick = () => logMealHandler(false);
  const logShareBtn = main.querySelector("#log-and-share-meal-btn");
  if (logShareBtn) logShareBtn.onclick = () => logMealHandler(true);

  const blurBtn = main.querySelector("#toggle-body-blur");
  if (blurBtn) blurBtn.onclick = () => { snapState.privacyBlur = !snapState.privacyBlur; render(); };

  const trigBody = main.querySelector("#trigger-body-upload");
  const fileBody = main.querySelector("#body-file-input");
  if (trigBody && fileBody) {
    trigBody.onclick = () => fileBody.click();
    fileBody.onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        snapState.imageDataUrl = reader.result;
        runBodyCheckIn();
      };
      reader.readAsDataURL(file);
    };
  }
  const runBodyBtn = main.querySelector("#run-body-demo-btn");
  if (runBodyBtn) runBodyBtn.onclick = runBodyCheckIn;

  // MOVE bindings
  const openMoveSurveyBtn = main.querySelector("#open-move-survey-btn");
  if (openMoveSurveyBtn) openMoveSurveyBtn.onclick = openMoveSurveySheet;

  const openMissedPlanBtn = main.querySelector("#open-missed-plan-btn");
  if (openMissedPlanBtn) openMissedPlanBtn.onclick = openMissedPlanSheet;

  const resetCatchupBtn = main.querySelector("#reset-catchup-btn");
  if (resetCatchupBtn) {
    resetCatchupBtn.onclick = () => {
      p.movePlan.catchUpMode = null;
      p.movePlan.lastAdjustedNote = "";
      saveState();
      playChime("tap");
      render();
      showToast("Back to your regular schedule!");
    };
  }

  main.querySelectorAll("[data-move-focus]").forEach((btn) => {
    btn.onclick = () => {
      p.movePlan.todayFocus = btn.dataset.moveFocus;
      saveState();
      playChime("tap");
      render();
    };
  });

  main.querySelectorAll("[data-week-day-idx]").forEach((btn) => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.weekDayIdx);
      p.movePlan.selectedDayIdx = idx;
      const dayItem = p.movePlan?.weekSchedule?.[idx];
      if (dayItem && dayItem.status !== "rest") {
        const cycle = { today: "done", planned: "done", done: "missed", missed: "today" };
        dayItem.status = cycle[dayItem.status] || "done";
      }
      saveState();
      playChime("tap");
      render();
    };
  });

  const parentPrevBtn = main.querySelector("#toggle-parent-preview-btn");
  if (parentPrevBtn) {
    parentPrevBtn.onclick = () => {
      state.parentPreview = !state.parentPreview;
      saveState();
      playChime("tap");
      render();
    };
  }

  main.querySelectorAll("[data-equip-pick]").forEach((btn) => {
    btn.onclick = () => {
      p.equipment = btn.dataset.equipPick;
      saveState();
      playChime("tap");
      render();
    };
  });

  main.querySelectorAll("[data-toggle-ex]").forEach((btn) => {
    btn.onclick = () => {
      const dayKey = `${p.id}_${getTodayKey()}`;
      if (!state.completedExercises[dayKey]) state.completedExercises[dayKey] = {};
      const cur = Boolean(state.completedExercises[dayKey][btn.dataset.toggleEx]);
      state.completedExercises[dayKey][btn.dataset.toggleEx] = !cur;
      saveState();
      if (!cur) {
        playChime("success");
        burstParticles();
      }
      render();
    };
  });

  main.querySelectorAll("[data-open-ex-guide]").forEach((btn) => {
    btn.onclick = () => openExerciseGuideSheet(btn.dataset.openExGuide);
  });

  main.querySelectorAll("[data-swap-ex]").forEach((btn) => {
    btn.onclick = () => openSwapSheet(btn.dataset.swapEx);
  });

  const shareParentBtn = main.querySelector("#share-parent-plan-btn");
  if (shareParentBtn) {
    shareParentBtn.onclick = () => {
      postToCircle(
        "family",
        `Amma & Nanna — found today's 50+ knee-safe routine (Chair Sit-to-Stand, Wall Push-Up & Water-Bottle Rows) in RozFit!`,
        "💪 Parent 50+ Plan"
      );
      burstParticles();
      state.activeCircleId = "family";
      setTab("circles");
    };
  }

  main.querySelectorAll("[data-open-lightbox]").forEach((btn) => {
    btn.onclick = () => {
      const src = btn.dataset.openLightbox;
      openSheet(
        `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <span class="card-kicker" style="margin:0;">Shared Photo</span>
          <button class="pill-btn is-soft" id="lb-close-btn" type="button">Close</button>
        </div>
        <div style="border-radius:18px; overflow:hidden; background:#070809; border:1px solid var(--card-border);">
          <img src="${escapeHtml(src)}" alt="Full size shared photo" style="width:100%; max-height:70dvh; object-fit:contain; display:block;" />
        </div>
        `,
        (panel) => {
          panel.querySelector("#lb-close-btn").onclick = closeSheet;
        }
      );
    };
  });

  // CIRCLES bindings (Feed, Follow, Stories, Groups & Pic Sharing)
  main.querySelectorAll("[data-share-post]").forEach((btn) => {
    btn.onclick = () => {
      const post = state.feedPosts.find((fp) => fp.id === btn.dataset.sharePost);
      if (!post) return;
      openSheet(
        `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <h3 style="margin:0; font-family:var(--font-serif); font-size:1.45rem; font-weight:400;">Send Post to...</h3>
          <button class="pill-btn is-soft" id="sp-close-btn" type="button">Done</button>
        </div>
        <div class="card-kicker" style="margin-bottom:6px;">Send to a Chat Pod</div>
        <div class="stack-12" style="gap:8px; margin-bottom:14px;">
          ${state.circles
            .map(
              (c) => `
            <button type="button" class="exercise-card" data-send-post-pod="${escapeHtml(c.id)}" style="text-align:left; padding:10px 12px;">
              <span class="profile-avatar" style="width:34px; height:34px; font-size:0.85rem;">${escapeHtml(c.name.charAt(0))}</span>
              <strong style="flex:1; font-size:0.86rem;">${escapeHtml(c.name)}</strong>
              <span class="micro-badge">Send</span>
            </button>`
            )
            .join("")}
        </div>
        <div class="card-kicker" style="margin-bottom:6px;">Send to a Friend</div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${COMMUNITY_PEOPLE.slice(0, 5)
            .map(
              (person) => `<button type="button" class="pill-btn is-soft" data-send-post-friend="${escapeHtml(person.name.split(" ")[0])}">${escapeHtml(person.name.split(" ")[0])}</button>`
            )
            .join("")}
        </div>
        `,
        (panel) => {
          panel.querySelector("#sp-close-btn").onclick = closeSheet;
          panel.querySelectorAll("[data-send-post-pod]").forEach((b) => {
            b.onclick = () => {
              const podId = b.dataset.sendPostPod;
              postToCircle(podId, `Shared ${post.authorName}'s post: "${post.caption}"`, post.badge || "Shared Post");
              playChime("success");
              closeSheet();
              showToast("Sent post to Chat Pod!");
            };
          });
          panel.querySelectorAll("[data-send-post-friend]").forEach((b) => {
            b.onclick = () => {
              playChime("success");
              closeSheet();
              showToast(`Sent post to ${b.dataset.sendPostFriend}!`);
            };
          });
        }
      );
    };
  });

  const openSocialComp = main.querySelector("#open-social-composer-btn");
  if (openSocialComp) openSocialComp.onclick = () => openSocialComposerSheet(false);

  const addStoryBtn = main.querySelector("#add-story-snap-btn");
  if (addStoryBtn) addStoryBtn.onclick = () => openSocialComposerSheet(true);

  main.querySelectorAll("[data-view-story]").forEach((btn) => {
    btn.onclick = () => openStoryViewer(btn.dataset.viewStory);
  });

  main.querySelectorAll("[data-circles-sub]").forEach((btn) => {
    btn.onclick = () => {
      state.circlesSubTab = btn.dataset.circlesSub;
      saveState();
      render();
    };
  });

  main.querySelectorAll("[data-feed-filter]").forEach((btn) => {
    btn.onclick = () => {
      state.feedFilter = btn.dataset.feedFilter;
      saveState();
      render();
    };
  });

  const peopleSearchInp = main.querySelector("#people-search-input");
  const bindFollowButtons = (scopeEl) => {
    scopeEl.querySelectorAll("[data-follow-id]").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.followId;
        const idx = state.followingIds.indexOf(id);
        if (idx >= 0) state.followingIds.splice(idx, 1);
        else state.followingIds.push(id);
        saveState();
        playChime("tap");
        render();
        showToast(idx >= 0 ? "Unfollowed" : "Following! Added to your feed");
      };
    });
  };
  bindFollowButtons(main);

  if (peopleSearchInp) {
    peopleSearchInp.oninput = (e) => {
      peopleSearchQuery = e.target.value;
      const box = main.querySelector("#creator-strip-box");
      if (box) {
        box.innerHTML = renderCreatorStripHtml();
        bindFollowButtons(box);
      }
    };
  }

  main.querySelectorAll("[data-like-feed]").forEach((btn) => {
    btn.onclick = () => {
      const post = state.feedPosts.find((pt) => pt.id === btn.dataset.likeFeed);
      if (post) {
        post.liked = !post.liked;
        post.likes += post.liked ? 1 : -1;
        saveState();
        playChime("tap");
        render();
      }
    };
  });

  main.querySelectorAll("[data-save-feed]").forEach((btn) => {
    btn.onclick = () => {
      const post = state.feedPosts.find((pt) => pt.id === btn.dataset.saveFeed);
      if (post) {
        post.saved = !post.saved;
        saveState();
        render();
        showToast(post.saved ? "Saved post!" : "Removed from saved");
      }
    };
  });

  main.querySelectorAll("[data-comment-form]").forEach((form) => {
    form.onsubmit = (e) => {
      e.preventDefault();
      const inp = form.querySelector("input");
      const val = inp?.value.trim();
      if (!val) return;
      const post = state.feedPosts.find((pt) => pt.id === form.dataset.commentForm);
      if (post) {
        post.comments.push({ author: p.name.split(" ")[0], text: val });
        saveState();
        playChime("tap");
        render();
      }
    };
  });

  const openCreateGrp = main.querySelector("#open-create-group-btn");
  if (openCreateGrp) openCreateGrp.onclick = openCreateGroupSheet;

  main.querySelectorAll("[data-open-group]").forEach((btn) => {
    btn.onclick = () => {
      state.activeCircleId = btn.dataset.openGroup;
      state.openedGroupId = btn.dataset.openGroup;
      saveState();
      playChime("tap");
      render();
    };
  });

  main.querySelectorAll("[data-join-comm]").forEach((btn) => {
    btn.onclick = () => {
      const cid = btn.dataset.joinComm;
      let existing = state.circles.find((c) => c.id === cid);
      if (!existing) {
        const comm = (state.communities || []).find((x) => x.id === cid);
        if (comm) {
          existing = clone(comm);
          state.circles.push(existing);
          showToast(`Joined ${comm.name}!`);
        }
      }
      state.activeCircleId = cid;
      state.openedGroupId = cid;
      saveState();
      playChime("success");
      render();
    };
  });

  const waBack = main.querySelector("#wa-back-btn");
  if (waBack) {
    waBack.onclick = () => {
      state.openedGroupId = null;
      saveState();
      render();
    };
  }

  const voiceBtn = main.querySelector("#record-voice-btn");
  if (voiceBtn) {
    voiceBtn.onclick = async () => {
      if (voiceBtn.dataset.recording === "1" && window.__rozfitRecorder) {
        window.__rozfitRecorder.stop();
        return;
      }
      if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined") {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const rec = new MediaRecorder(stream);
          const chunks = [];
          const startedAt = Date.now();
          rec.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
          rec.onstop = () => {
            stream.getTracks().forEach((tr) => tr.stop());
            const secs = Math.max(2, Math.round((Date.now() - startedAt) / 1000));
            const blob = new Blob(chunks, { type: "audio/webm" });
            const reader = new FileReader();
            reader.onload = () => {
              postToCircle(state.activeCircleId, "Sent a voice note", "🎙️ Voice Note", null, {
                audioUrl: reader.result,
                duration: `0:${String(secs).padStart(2, "0")}`
              });
              render();
              showToast("Voice note sent!");
            };
            reader.readAsDataURL(blob);
          };
          window.__rozfitRecorder = rec;
          rec.start();
          voiceBtn.dataset.recording = "1";
          voiceBtn.classList.add("is-recording");
          showToast("🎙️ Recording... tap mic again to send");
          return;
        } catch {
          // Permission denied or headless browser -> clean simulated voice note
        }
      }
      postToCircle(state.activeCircleId, "Shared a quick voice check-in: 'Walk done & feeling great today!'", "🎙️ Voice Note", null, {
        audioUrl: null,
        duration: "0:06"
      });
      render();
      showToast("Voice note posted!");
    };
  }

  main.querySelectorAll("[data-play-voice]").forEach((btn) => {
    btn.onclick = () => {
      const circle = state.circles.find((c) => c.id === state.activeCircleId);
      const post = circle?.posts.find((pt) => pt.id === btn.dataset.playVoice);
      if (post?.voiceNote?.audioUrl) {
        const audio = new Audio(post.voiceNote.audioUrl);
        audio.play();
      } else if (post) {
        speakText(post.text);
      }
      playChime("tap");
    };
  });

  const sendPicBtn = main.querySelector("#send-group-pic-btn");
  const grpPicInput = main.querySelector("#group-pic-input");
  if (sendPicBtn && grpPicInput) {
    sendPicBtn.onclick = () => grpPicInput.click();
    grpPicInput.onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        postToCircle(state.activeCircleId, "Shared a daily photo update!", "📷 Photo", reader.result);
        burstParticles();
        render();
        showToast("Photo sent to group!");
      };
      reader.readAsDataURL(file);
    };
  }

  main.querySelectorAll("[data-circle-pick]").forEach((btn) => {
    btn.onclick = () => {
      state.activeCircleId = btn.dataset.circlePick;
      saveState();
      render();
    };
  });

  main.querySelectorAll("[data-sticker]").forEach((btn) => {
    btn.onclick = () => {
      postToCircle(state.activeCircleId, btn.dataset.sticker, btn.dataset.chip);
      burstParticles();
      render();
      showToast("Posted check-in!");
    };
  });

  main.querySelectorAll("[data-react-post]").forEach((btn) => {
    btn.onclick = () => {
      const circle = state.circles.find((c) => c.id === state.activeCircleId);
      const post = circle?.posts.find((pt) => pt.id === btn.dataset.reactPost);
      if (post) {
        const key = btn.dataset.reactKey;
        post.reactions[key] = (post.reactions[key] || 0) + 1;
        saveState();
        playChime("tap");
        render();
      }
    };
  });

  const compForm = main.querySelector("#circle-composer-form");
  if (compForm) {
    compForm.onsubmit = (e) => {
      e.preventDefault();
      const inp = main.querySelector("#circle-msg-input");
      const val = inp?.value.trim();
      if (!val) return;
      postToCircle(state.activeCircleId, val, "💬 Message");
      render();
    };
  }
}

// Global shell bindings
function initGlobalChrome() {
  document.querySelectorAll(".dock-btn, .dock-snap-fab").forEach((btn) => {
    btn.onclick = () => {
      playChime("tap");
      setTab(btn.dataset.tab);
    };
  });

  const profSwitcher = document.getElementById("profile-switcher-btn");
  if (profSwitcher) profSwitcher.onclick = openProfileSheet;
  const musicHubBtn = document.getElementById("music-hub-btn");
  if (musicHubBtn) musicHubBtn.onclick = openMusicSheet;
  const wellHubBtn = document.getElementById("wellness-hub-btn");
  if (wellHubBtn) wellHubBtn.onclick = openWellnessSheet;

  const toggleTheme = () => {
    state.theme = state.theme === "light" ? "dark" : "light";
    saveState();
    playChime("tap");
    render();
  };
  const themeBtn = document.getElementById("theme-toggle-btn");
  if (themeBtn) themeBtn.onclick = toggleTheme;
  const deskThemeBtn = document.getElementById("desktop-theme-btn");
  if (deskThemeBtn) deskThemeBtn.onclick = toggleTheme;

  const langCycleBtn = document.getElementById("lang-cycle-btn");
  if (langCycleBtn) {
    langCycleBtn.onclick = () => {
      const idx = LANG_ORDER.indexOf(state.lang);
      state.lang = LANG_ORDER[(idx + 1) % LANG_ORDER.length];
      saveState();
      playChime("tap");
      render();
      showToast(`Language: ${LANG_LABELS[state.lang]}`);
    };
  }

  document.getElementById("desktop-calm-btn").onclick = () => {
    const p = getProfile();
    p.calmMode = !p.calmMode;
    saveState();
    render();
    showToast(p.calmMode ? "50+ Calm Large Text On" : "Standard Gen-Z View");
  };

  document.getElementById("desktop-sound-btn").onclick = () => {
    state.soundOn = !state.soundOn;
    saveState();
    syncShellChrome();
  };
}

async function loadRecipesFromSupabase() {
  try {
    const list = await fetchAllRecipesFromDb();
    if (Array.isArray(list) && list.length > 0) {
      dbRecipes = list;
    }
  } catch (err) {
    console.warn("Could not load recipes from Supabase:", err);
  }
}

async function hydrateUserFromSupabase(user) {
  try {
    const dbProf = await fetchMyProfileFromDb(user.id);
    if (!dbProf) {
      authState.needsProfileSetup = true;
      render();
      return;
    }
    authState.needsProfileSetup = false;
    const prof = ensureProfileDefaults({
      ...makeEmptyProfile(user.id, user.email),
      id: dbProf.id,
      name: dbProf.display_name,
      avatar: (dbProf.display_name || "R").slice(0, 1).toUpperCase(),
      age: dbProf.age,
      gender: dbProf.gender,
      weightKg: Number(dbProf.weight_kg),
      targetWeightKg: Number(dbProf.target_weight_kg),
      heightCm: dbProf.height_cm,
      diet: dbProf.diet,
      equipment: dbProf.equipment,
      goalMode: dbProf.goal_mode,
      dailyBudgetKcal: dbProf.daily_budget_kcal,
      proteinTargetG: dbProf.protein_target_g,
      fiberTargetG: dbProf.fiber_target_g,
      stepsTarget: dbProf.steps_target,
      avatarUrl: dbProf.avatar_url,
      city: dbProf.city,
      movePlan: dbProf.move_plan && Object.keys(dbProf.move_plan).length ? dbProf.move_plan : undefined,
      cycleDay: dbProf.cycle_config?.cycleDay || 14,
      cycleLength: dbProf.cycle_config?.cycleLength || 28
    });
    if (dbProf.avatar_url) {
      state.avatarImages[prof.id] = dbProf.avatar_url;
    }

    const [meals, metrics, meds, posts, follows, allProfs] = await Promise.all([
      fetchTodayMealsFromDb(user.id).catch(() => []),
      fetchTodayMetricsFromDb(user.id).catch(() => null),
      fetchMedicinesFromDb(user.id).catch(() => []),
      fetchPostsFromDb().catch(() => []),
      fetchMyFollowsFromDb(user.id).catch(() => []),
      fetchAllProfilesFromDb().catch(() => [])
    ]);

    prof.mealsToday = meals;
    prof.medicines = meds;
    if (metrics) {
      prof.stepsToday = metrics.steps_today || 0;
      prof.waterGlasses = metrics.water_glasses || 0;
      prof.mood = metrics.mood || "calm";
      prof.cycleSignals = Array.isArray(metrics.cycle_signals) ? metrics.cycle_signals : [];
      const exMap = {};
      (metrics.completed_exercises || []).forEach((id) => { exMap[id] = true; });
      state.completedExercises[prof.id] = exMap;
    }

    state.profiles = [prof];
    state.activeProfileId = prof.id;
    state.followingIds = follows;
    COMMUNITY_PEOPLE = allProfs
      .filter((pr) => pr.id !== user.id)
      .map((pr) => ({
        id: pr.id,
        name: pr.display_name,
        handle: `@${(pr.display_name || "user").toLowerCase().replace(/[^a-z0-9]/g, "")}`,
        city: pr.city || "India",
        ageTag: `${pr.age || 25} yrs`,
        avatar: (pr.display_name || "U").slice(0, 1).toUpperCase()
      }));

    if (Array.isArray(posts) && posts.length > 0) {
      state.feedPosts = posts.map((pt) => ({
        id: pt.id,
        authorId: pt.user_id,
        authorName: pt.profiles?.display_name || "RozFit Member",
        avatar: (pt.profiles?.display_name || "R").slice(0, 1).toUpperCase(),
        tag: pt.tag || "Check-In",
        body: pt.body,
        image: pt.image_url || null,
        likes: pt.likes_count || 0,
        liked: false,
        time: new Date(pt.created_at).toLocaleDateString()
      }));
    }
  } catch (err) {
    console.warn("Hydration error:", err);
  }
  render();
}

async function handleSignedInSession(session) {
  authState.session = session;
  authState.user = session?.user || null;
  authState.ready = true;
  if (authState.user) {
    await hydrateUserFromSupabase(authState.user);
  } else {
    render();
  }
}

initGlobalChrome();
render();

(async function bootRozFit() {
  await loadRecipesFromSupabase();
  const { data } = await supabase.auth.getSession();
  await handleSignedInSession(data?.session || null);
  supabase.auth.onAuthStateChange(async (_event, session) => {
    await handleSignedInSession(session || null);
  });
})();
