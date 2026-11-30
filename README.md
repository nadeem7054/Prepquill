# Prepquill – AI-Powered Interview Preparation Platform

**Prepare smarter. Practise confidently. Get interview-ready.**

Prepquill is an AI-powered interview preparation platform designed to help students, freshers, and professionals prepare for technical and behavioural interviews through structured learning, mock interviews, AI-based feedback, and progress tracking.

The platform brings interview preparation tools together in one place, allowing users to practise according to their target role, experience level, interview round, and preferred language.

---

## 🚀 Key Features

### 1. Interview Preparation
- Role-based question bank.
- Questions categorized by technical topics and interview categories.
- Search and filter questions.
- Prepared answers and explanations.
- Bookmark questions for later.
- Track completed and learned questions.

### 2. AI-Powered Mock Interviews
- Generate interview questions based on selected roles and experience levels.
- Timed practice and challenge modes.
- Multiple interview rounds:
  - Technical
  - Aptitude
  - Verbal
  - HR / Behavioural
  - Group Discussion
- Company-specific practice packs.
- English, Hindi, and Hinglish question support.
- Optional resume-based question personalization.

### 3. AI Answer Evaluation
Get structured feedback after answering interview questions:

- Score out of 10.
- Strengths of your answer.
- Missing key points.
- Improved sample answer.
- Suggestions and improvement tips.
- Optional follow-up questions.
- Speaking statistics, including word count, filler words, and estimated speaking pace.

### 4. Coding Practice
- Dedicated coding practice section.
- JavaScript coding problems.
- Code editor with sample test cases.
- Restricted sandbox execution.

### 5. Progress Tracking
- Interview performance history.
- Daily practice goals.
- Learning streaks.
- Experience points (XP) and achievement badges.
- Weak-area identification.
- Seven-day personalized study plan.
- Spaced revision after 1, 3, and 7 days.
- Saved and resumable interview sessions.

### 6. Authentication and Data Management
- Email and password authentication.
- Guest mode without registration.
- Optional Supabase cloud synchronization.
- Local device storage.
- Password reset and email verification.
- Offline/local-only practice support.

### 7. Android Support
- Android application packaging using Capacitor.
- Voice input support.
- Question read-aloud functionality.
- Daily local reminders.

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Application framework and API routes |
| React 18 | User interface |
| TypeScript 5 | Application development |
| Tailwind CSS 3 | Styling and responsive design |
| Google Gemini 2.5 Flash | AI question generation and answer evaluation |
| Google Generative AI SDK | Gemini API integration |
| Supabase | Authentication and cloud database |
| Capacitor 8 | Android application packaging |
| Browser Local Storage | Local data persistence |
| JavaScript | Coding practice execution |

---

## ⚙️ Installation and Setup

Follow these steps to run Prepquill locally.

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git
- A modern web browser

Optional services:
- Google Gemini API key
- Supabase project
- Android Studio and Android SDK (for Android development)

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/prepquill.git
```

### 2. Navigate to the Project

```bash
cd prepquill
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env.local` file in the project root.

Add the Gemini and Supabase configuration using the exact variable names expected by the project source code.

Example:

```env
GEMINI_API_KEY=your_gemini_api_key

NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_public_key
```

**Important:** These are example variable names. Check the project's configuration and source code for the exact names. Never expose Gemini API keys or Supabase service-role keys in frontend code or commit secret credentials to GitHub.

### 5. Run the Development Server

```bash
npm run dev
```

Open your browser and visit:

```text
http://localhost:3000
```

---

## 🧠 How Prepquill Works

The platform provides two primary learning paths:

**Prepare with Questions**

1. Select your target role.
2. Choose your experience level.
3. Browse the question bank.
4. Read answers and explanations.
5. Bookmark questions and track learning progress.

**Test My Knowledge**

1. Select your interview round.
2. Choose timed practice or challenge mode.
3. Select the number of questions and preferred language.
4. Answer questions one at a time.
5. Receive AI-generated evaluation and feedback.
6. Review your performance and follow the study plan.

---

## 🔐 Privacy and Security

Prepquill follows several privacy-conscious design practices:

- Gemini API requests are handled through server-side routes.
- Supabase access is controlled through user authentication and database access policies.
- Guest-mode data remains on the device.
- Uploaded resume files are processed for session personalization and are not stored by the application.
- AI responses are validated before being used.
- Coding practice runs in a restricted worker without network access.

---

## 📱 Application Modes

| Mode | Description |
|---|---|
| AI-powered mode | Uses Gemini for question generation, follow-ups, resume personalization, and answer evaluation. |
| Local-only mode | Uses curated questions and local key-concept-based scoring without requiring cloud services. |
| Android mode | Packages the application using Capacitor for Android devices. |

Note: Local-only mode has limited functionality. AI-generated feedback, resume personalization, multilingual question generation, and cloud synchronization are not available in this mode.

---

## 🧪 Testing

The project includes a functional test plan covering 35 test cases.

Testing covers:
- Homepage and navigation.
- Role and experience selection.
- Question bank and filtering.
- Mock interview configuration.
- Answer submission and evaluation.
- Results and progress tracking.
- Authentication and resume personalization.
- Coding practice.
- Daily goals and reminders.
- Study plans and spaced revision.

All 35 functional test cases were manually executed by the team and recorded as tested.

---

## 🔮 Future Scope

Potential future enhancements include:

- More programming languages for coding practice.
- Advanced speech and communication analysis.
- Improved AI evaluation with human-reviewed benchmarks.
- Additional interview roles and company practice packs.
- More detailed analytics and performance reports.
- Larger-scale usability and effectiveness studies.

---

## 👨‍💻 Project Team

Developed as a collaborative academic project by:

| Team Member | Role |
|---|---|
| Nadeem Ansari | Group Leader |
| Aniket Kumar Patel | Team Member |
| Rajnish Kumar Chaudhary | Team Member |
| Vivek Yadav | Team Member |

**Project Guide:** Ms. Anjali Yadav

**Institution:** Goel Institute of Technology & Management, Lucknow

**University:** Dr. A.P.J. Abdul Kalam Technical University (AKTU)

**Academic Session:** 2026–2027

---

## 📌 Project Status

**Academic Project – Developed and Functionally Tested**

Prepquill implements a complete interview preparation workflow. Its effectiveness in improving actual interview performance has not yet been established through a user study.

---

## 🤝 Contributing

Contributions, suggestions, and feedback are welcome.

If you would like to improve Prepquill:

1. Fork this repository.
2. Create a new feature branch.
3. Make your changes.
4. Submit a pull request.

---

## 📄 License

No open-source license has been specified yet. All rights are reserved by the project authors unless a license is added to this repository.

---

**Prepquill – Your Interview Preparation Companion.**
