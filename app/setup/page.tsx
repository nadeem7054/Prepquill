"use client";

import { ChangeEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useInterview } from "../../lib/InterviewContext";
import {
  PROFILE_LEVELS,
  PROFILE_ROLES,
  readUserProfile,
  writeUserProfile,
} from "../../lib/userProfile";
import { loadCloudProfile, saveCloudProfile } from "../../lib/supabasePersistence";
import { setSaveStatus } from "../../lib/saveIndicator";
import { localMode } from "../../lib/localMode";

const roles = PROFILE_ROLES;
const levels = PROFILE_LEVELS;

export default function SetupPage() {
  const router = useRouter();
  const store = useInterview();
  const [step, setStep] = useState(1);
  const [customRole, setCustomRole] = useState("");
  const [mode, setMode] = useState<"test" | "prepare">("test");
  const [resumeConsent, setResumeConsent] = useState(false);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeMessage, setResumeMessage] = useState("");

  useEffect(() => {
    if (!store.hydrated) return;
    const profile = readUserProfile();
    if (!store.role && profile.role) store.setRole(profile.role);
    if (!store.level && profile.level) store.setLevel(profile.level);
    let active = true;
    loadCloudProfile().then((cloudProfile) => {
      if (!active || !cloudProfile) return;
      const mergedProfile = {
        name: profile.name || cloudProfile.name,
        email: profile.email || cloudProfile.email,
        role: profile.role || cloudProfile.role,
        level: profile.level || cloudProfile.level,
        dailyGoalMinutes: cloudProfile.dailyGoalMinutes,
      };
      writeUserProfile(mergedProfile);
      if (!store.role && mergedProfile.role) store.setRole(mergedProfile.role);
      if (!store.level && mergedProfile.level) store.setLevel(mergedProfile.level);
    }).catch((error) => {
      console.error("Could not load cloud profile during setup:", error);
      setSaveStatus("offline");
    });
    setStep(1);
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.hydrated]);

  useEffect(() => {
    if (!store.hydrated) return;
    const mode = new URLSearchParams(window.location.search).get("mode");
    if (mode === "prepare") {
      setMode("prepare");
      store.setMode("prepare");
    } else {
      setMode("test");
      store.setMode("test");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.hydrated]);

  function selectRole(role: string) {
    if (store.role !== role) store.setTopics([]);
    store.setRole(role);
    setCustomRole("");
  }

  async function uploadResume(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setResumeMessage("Resume files must be 5 MB or smaller.");
      return;
    }

    const form = new FormData();
    form.append("resume", file);
    form.append("role", store.role);
    setResumeLoading(true);
    setResumeMessage("Reading resume and preparing your private interview profile...");
    try {
      const response = await fetch("/api/resume-summary", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok || typeof result.summary !== "string") {
        throw new Error(result.error ?? "Resume processing failed.");
      }
      store.setResumeSummary(result.summary);
      setResumeMessage("Resume profile ready. It stays in memory for this session and is not saved to Supabase.");
    } catch (error) {
      console.error("Could not process uploaded resume:", error);
      setResumeMessage(error instanceof Error ? error.message : "Could not process this resume.");
    } finally {
      setResumeLoading(false);
    }
  }

  async function continueSetup() {
    const profile = {
      ...readUserProfile(),
      role: store.role.trim(),
      level: store.level,
    };
    try {
      writeUserProfile(profile);
      setSaveStatus("saving");
      const saved = await saveCloudProfile(profile);
      setSaveStatus(saved ? "saved" : "offline");
    } catch (error) {
      console.error("Could not sync role and experience to Supabase:", error);
      setSaveStatus("offline");
    }
    router.push(mode === "prepare" ? "/prepare" : "/test-options");
  }

  const activeRole = customRole.trim() || store.role;

  if (!store.hydrated) {
    return (
      <div className="inner-page">
        <section className="content-card" role="status">Loading your saved selection...</section>
      </div>
    );
  }

  return (
    <div className="inner-page">
      <div className="stepper" aria-label="Setup progress">
        <span className={step >= 1 ? "active" : ""}><b>1</b> Role</span>
        <i />
        <span className={step >= 2 ? "active" : ""}><b>2</b> Experience</span>
      </div>

      {step === 1 && (
        <section className="content-card">
          <div className="section-heading">
            <span className="section-kicker">Step 1 of 2</span>
            <h1>Choose your target role</h1>
            <p>Select the role you are preparing to interview for.</p>
          </div>
          <div className="option-grid role-grid">
            {roles.map((role) => (
              <button
                type="button"
                key={role}
                className={`choice-card ${store.role === role && !customRole ? "selected" : ""}`}
                onClick={() => selectRole(role)}
              >
                {store.role === role && !customRole && <span className="check-icon">✓</span>}
                {role}
              </button>
            ))}
          </div>
          <label className="field-label" htmlFor="custom-role">Or enter another role</label>
          <input
            id="custom-role"
            className="text-field"
            value={customRole}
            onChange={(event) => {
              setCustomRole(event.target.value);
              const role = event.target.value.trim();
              if (store.role !== role) store.setTopics([]);
              store.setRole(role);
            }}
            placeholder="e.g. DevOps Engineer"
          />
          <div className="button-row split">
            <button type="button" className="secondary-button" onClick={() => router.replace("/")}>
              Back to home
            </button>
            <button
              type="button"
              className="primary-button"
              disabled={!activeRole}
              title={!activeRole ? "Choose a role to continue" : undefined}
              onClick={() => setStep(2)}
            >
              Next
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="content-card">
          <div className="section-heading">
            <span className="section-kicker">Step 2 of 2</span>
            <h1>Choose your experience</h1>
            <p>Questions will be matched to your selected level.</p>
          </div>
          <div className="option-grid level-grid">
            {levels.map((level) => (
              <button
                type="button"
                key={level}
                className={`choice-card ${store.level === level ? "selected" : ""}`}
                onClick={() => store.setLevel(level)}
              >
                {store.level === level && <span className="check-icon">✓</span>}
                {level}
              </button>
            ))}
          </div>
          <section className="resume-upload" aria-labelledby="resume-heading">
            <h2 id="resume-heading">Personalize questions with your resume <span className="optional">Optional</span></h2>
            <p>Upload a text-based PDF, TXT, or Markdown resume. Its contents are sent to Gemini to create a short interview profile; the resume file is not stored.</p>
            {localMode ? (
              <p className="optional">Resume-based questions need online Gemini mode. Your offline practice still works without a resume.</p>
            ) : (
              <>
                <label className="resume-consent">
                  <input
                    type="checkbox"
                    checked={resumeConsent}
                    onChange={(event) => setResumeConsent(event.target.checked)}
                  />
                  I agree to send this resume to Gemini for question personalization.
                </label>
                <input
                  className="text-field"
                  type="file"
                  accept=".pdf,.txt,.md,application/pdf,text/plain"
                  disabled={!resumeConsent || resumeLoading || !store.role}
                  onChange={uploadResume}
                  aria-label="Upload resume"
                />
              </>
            )}
            {store.resumeSummary && (
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  store.setResumeSummary("");
                  setResumeMessage("Resume profile cleared.");
                }}
              >
                Clear resume profile
              </button>
            )}
            {resumeMessage && <p role="status">{resumeMessage}</p>}
          </section>
          <div className="button-row split">
            <button type="button" className="secondary-button" onClick={() => setStep(1)}>Back</button>
            <button
              type="button"
              className="primary-button"
              disabled={!store.level}
              title={!store.level ? "Choose an experience level to continue" : undefined}
              onClick={continueSetup}
            >
              {mode === "prepare" ? "Start preparing" : "Continue"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
