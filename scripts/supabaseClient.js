import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

export const SUPABASE_URL = "https://nojcmgdycmyhklmwtyrd.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_A4_0w0t41oPqbhGb48gXfA_o8P3Li3U";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

export function getTodayIsoDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function sendEmailOtp(email) {
  return supabase.auth.signInWithOtp({
    email: email.trim(),
    options: {
      shouldCreateUser: true,
      emailRedirectTo: window.location.origin + window.location.pathname
    }
  });
}

export async function verifyEmailOtp(email, token) {
  return supabase.auth.verifyOtp({
    email: email.trim(),
    token: token.trim(),
    type: "email"
  });
}

export async function signOutUser() {
  return supabase.auth.signOut();
}

export async function fetchAllRecipesFromDb() {
  const { data, error } = await supabase
    .from("recipes")
    .select("*")
    .order("title", { ascending: true });
  if (error) throw error;
  return (data || []).map((r) => ({
    id: r.id,
    title: r.title,
    cuisine: r.cuisine || "Global",
    category: r.category || "main",
    diet: r.diet || "veg",
    costPerServing: r.cost_per_serving ?? 35,
    prepMins: r.prep_mins ?? 20,
    kcal: r.kcal ?? 300,
    protein: r.protein_g ?? 15,
    carbs: r.carbs_g ?? 32,
    fiber: r.fiber_g ?? 5,
    photoUrl: r.image_url,
    isWeb: false,
    plainTag: r.plain_tag || `${r.cuisine} · ${r.protein_g || 15}g Protein`,
    hairNote: r.hair_note || "Fresh whole-food ingredients.",
    replaces: r.replaces || "Takeout (~₹280)",
    tags: Array.isArray(r.tags) ? r.tags : [],
    layers: Array.isArray(r.ingredients) ? r.ingredients : [],
    steps: Array.isArray(r.steps) ? r.steps : []
  }));
}

export async function fetchMyProfileFromDb(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function upsertMyProfileToDb(userId, prof) {
  const row = {
    id: userId,
    display_name: prof.name || "RozFit Member",
    age: Number(prof.age || 25),
    gender: prof.gender || "female",
    weight_kg: Number(prof.weightKg || 65),
    target_weight_kg: Number(prof.targetWeightKg || 60),
    height_cm: Number(prof.heightCm || 165),
    diet: prof.diet || "veg",
    equipment: prof.equipment || "mat",
    goal_mode: prof.goalMode || "loss",
    daily_budget_kcal: Number(prof.dailyBudgetKcal || 1650),
    protein_target_g: Number(prof.proteinTargetG || 65),
    fiber_target_g: Number(prof.fiberTargetG || 28),
    steps_target: Number(prof.stepsTarget || 7000),
    avatar_url: prof.avatarUrl || null,
    city: prof.city || "India",
    move_plan: prof.movePlan || {},
    cycle_config: {
      cycleDay: prof.cycleDay || 14,
      cycleLength: prof.cycleLength || 28
    },
    updated_at: new Date().toISOString()
  };
  const { data, error } = await supabase.from("profiles").upsert(row).select().single();
  if (error) throw error;
  return data;
}

export async function fetchAllProfilesFromDb() {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, city, avatar_url, gender, age")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return data || [];
}

export async function fetchTodayMealsFromDb(userId, dateStr = getTodayIsoDate()) {
  const { data, error } = await supabase
    .from("meal_logs")
    .select("*")
    .eq("user_id", userId)
    .eq("log_date", dateStr)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data || []).map((m) => ({
    id: m.id,
    title: m.title,
    kcal: m.kcal,
    protein: m.protein_g,
    carbs: m.carbs_g,
    fiber: m.fiber_g,
    home: m.home_cooked,
    tag: m.tag,
    time: new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  }));
}

export async function insertMealLogToDb(userId, meal, dateStr = getTodayIsoDate()) {
  const { data, error } = await supabase
    .from("meal_logs")
    .insert({
      user_id: userId,
      log_date: dateStr,
      title: meal.title,
      kcal: Math.round(meal.kcal || 0),
      protein_g: Math.round(meal.protein || 0),
      carbs_g: Math.round(meal.carbs || 0),
      fiber_g: Math.round(meal.fiber || 0),
      home_cooked: meal.home !== false,
      tag: meal.tag || "Home Meal"
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchTodayMetricsFromDb(userId, dateStr = getTodayIsoDate()) {
  const { data, error } = await supabase
    .from("daily_metrics")
    .select("*")
    .eq("user_id", userId)
    .eq("metric_date", dateStr)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function upsertTodayMetricsToDb(userId, metrics, dateStr = getTodayIsoDate()) {
  const { error } = await supabase.from("daily_metrics").upsert({
    user_id: userId,
    metric_date: dateStr,
    steps_today: Math.round(metrics.stepsToday || 0),
    water_glasses: Math.round(metrics.waterGlasses || 0),
    mood: metrics.mood || "calm",
    completed_exercises: metrics.completedExercises || [],
    cycle_signals: metrics.cycleSignals || [],
    updated_at: new Date().toISOString()
  });
  if (error) throw error;
}

export async function fetchMedicinesFromDb(userId) {
  const { data, error } = await supabase
    .from("medicines")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data || []).map((m) => ({
    id: m.id,
    name: m.name,
    dosage: m.dosage,
    schedule: m.schedule_label,
    frequency: m.frequency,
    takenToday: Boolean(m.taken_today && m.last_taken_date === getTodayIsoDate())
  }));
}

export async function insertMedicineToDb(userId, med) {
  const { data, error } = await supabase
    .from("medicines")
    .insert({
      user_id: userId,
      name: med.name,
      dosage: med.dosage || "",
      schedule_label: med.schedule || "Morning",
      frequency: med.frequency || "daily"
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function toggleMedicineInDb(medId, taken) {
  const { error } = await supabase
    .from("medicines")
    .update({
      taken_today: taken,
      last_taken_date: taken ? getTodayIsoDate() : null
    })
    .eq("id", medId);
  if (error) throw error;
}

export async function fetchPostsFromDb() {
  const { data, error } = await supabase
    .from("posts")
    .select("*, profiles:user_id(display_name, avatar_url, city)")
    .order("created_at", { ascending: false })
    .limit(40);
  if (error) throw error;
  return data || [];
}

export async function insertPostToDb(userId, post) {
  const { data, error } = await supabase
    .from("posts")
    .insert({
      user_id: userId,
      circle_slug: post.circleSlug || "family",
      tag: post.tag || "Check-In",
      body: post.body,
      image_url: post.imageUrl || null
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchMyFollowsFromDb(userId) {
  const { data, error } = await supabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", userId);
  if (error) throw error;
  return (data || []).map((r) => r.following_id);
}

export async function toggleFollowInDb(userId, targetId, isFollowing) {
  if (isFollowing) {
    const { error } = await supabase
      .from("follows")
      .delete()
      .eq("follower_id", userId)
      .eq("following_id", targetId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("follows")
      .insert({ follower_id: userId, following_id: targetId });
    if (error) throw error;
  }
}
