# AI SkillFit — Karnataka Workforce Assessment Platform

AI-powered video interview platform for screening blue-collar and polytechnic-skilled candidates across Karnataka. Conducts AI-led interviews in Kannada, Hindi, and English, scores responses, detects fraud/duplicates, and classifies candidates for government administrators.

---

## Prerequisites

- Python 3.10+
- Node.js 18+
- npm 9+

---

## Running the App

### 1. Backend

Run from the **project root** (not inside the `backend` folder):

```bash
pip install fastapi uvicorn[standard] python-multipart pydantic openai
uvicorn backend.app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`.  
Interactive docs at `http://localhost:8000/docs`.

The SQLite database (`skillfit.db`) and question seed data are created automatically on first startup.

### 2. Frontend

```bash
cd frontend
npm install
npm start
```

The app will open at `http://localhost:3000`.

The frontend proxies API calls to `http://localhost:8000` via the `proxy` field in `package.json` — no extra config needed.

---

## Demo Credentials

**Candidate flow:** open `http://localhost:3000` and follow the onboarding steps.

**Admin dashboard:** go to `http://localhost:3000/admin`
- State admin: `admin` / `admin123`
- District admin: `district` / `district123`

---

## Project Structure

```
├── backend/
│   ├── app/
│   │   ├── core/         # Database (SQLite for prototype)
│   │   ├── models/       # Pydantic schemas
│   │   ├── routers/      # sessions.py, admin.py
│   │   └── services/     # stt, tts, assessment, integrity, fitment
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── pages/        # All screens
│       ├── types/        # TypeScript interfaces
│       └── api.ts        # API client
└── .kiro/specs/          # Requirements, design, tasks
```

---

## Kannada Audio (Text-to-Speech)

The interview screen reads questions aloud using the browser's Web Speech API. Kannada audio requires the `kn-IN` voice to be installed on your OS.

**Windows — install Kannada voice:**
1. Settings → Time & Language → Speech
2. Click "Add voices" → search "Kannada" → install
3. Restart your browser

If no Kannada voice is found, the app automatically falls back to an available English voice so the interview still works.

---

## Typing in Kannada / Hindi

To type Kannada or Hindi in the name field on the profile form:

**Windows — add Kannada/Hindi keyboard:**
1. Settings → Time & Language → Language & Region
2. Click "Add a language" → search and add "Kannada" or "Hindi"
3. Use `Win + Space` to switch between keyboards while typing

On Android/iOS, selecting Kannada or Hindi at the language selection screen will automatically prompt the correct keyboard when you tap the name field.
