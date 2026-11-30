export type UserProfile = {
  name: string;
  email: string;
  role: string;
  level: string;
  dailyGoalMinutes: number;
};

export const EMPTY_USER_PROFILE: UserProfile = {
  name: "",
  email: "",
  role: "",
  level: "",
  dailyGoalMinutes: 20,
};

export const PROFILE_ROLES = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Data Analyst",
  "ML Engineer",
  "AI/ML Engineer",
  "DSA & Core CS",
  "QA Tester",
];

export const PROFILE_LEVELS = [
  "Fresher",
  "Junior (1-3 yrs)",
  "Mid (3-5 yrs)",
  "Senior (5+ yrs)",
];

const PROFILE_KEY = "prepquill-user-profile";

export function readUserProfile(): UserProfile {
  try {
    const saved = window.localStorage.getItem(PROFILE_KEY);
    if (!saved) return EMPTY_USER_PROFILE;
    const profile: Partial<UserProfile> = JSON.parse(saved);
    return {
      name: typeof profile.name === "string" ? profile.name : "",
      email: typeof profile.email === "string" ? profile.email : "",
      role: typeof profile.role === "string" ? profile.role : "",
      level: typeof profile.level === "string" ? profile.level : "",
      dailyGoalMinutes:
        typeof profile.dailyGoalMinutes === "number" &&
        Number.isInteger(profile.dailyGoalMinutes) &&
        profile.dailyGoalMinutes >= 1 &&
        profile.dailyGoalMinutes <= 240
          ? profile.dailyGoalMinutes
          : 20,
    };
  } catch (error) {
    console.error("Could not load the saved Prepquill profile:", error);
    return EMPTY_USER_PROFILE;
  }
}

export function writeUserProfile(profile: UserProfile) {
  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}
