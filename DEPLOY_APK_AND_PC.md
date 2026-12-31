# Hexavora — Android APK & PC Desktop App Guide

This repository is set up so one GitHub repo builds both:
- **PC Desktop App** — installable standalone PWA straight from your hosted URL (Chrome / Edge).
- **Android APK** — built automatically in GitHub Actions via Capacitor (no local Android Studio required).

---

## Step 1: Deploy the Hosted Backend + PC PWA

Connect this GitHub repository to **Render**, **Railway**, **Fly.io**, or **Google Cloud Run** using the included `Dockerfile`.

Set these **server-only environment variables** in your hosting dashboard:
- `GEMINI_API_KEY` — enables Cloud AI Architect (`/api/ai/chat`).
- `DEVELOPER_ACCESS_KEY` — protects Developer Admin access.
- `TESTER_ACCESS_KEY` — protects Tester access.
- `ACCESS_SESSION_SECRET` *(recommended)* — random long string so access sessions stay valid across server restarts.
- `ALLOWED_ORIGINS` *(optional)* — comma-separated extra web origins if needed. Capacitor APK origins (`https://localhost`, `capacitor://localhost`, `http://localhost`) are already allowed.

Once deployed, note your live HTTPS URL (for example, `https://hexavora.onrender.com`).

> **Note for Custom Music OGG conversion:** The `Dockerfile` already includes `ffmpeg`, so uploading audio and converting to `.ogg` works out of the box.

---

## Step 2: Set `VITE_API_BASE_URL` & Build the Android APK

1. Open your GitHub repository → **Settings** → **Secrets and variables** → **Actions** → **Variables** tab.
2. Click **New repository variable**:
   - **Name:** `VITE_API_BASE_URL`
   - **Value:** your live backend URL from Step 1 (no trailing slash or `/api`, e.g. `https://hexavora.onrender.com`).
3. Open the **Actions** tab → select **Build Android APK** → click **Run workflow** (it also runs automatically on every push to `main`).
4. When the job finishes, download **`hexavora-debug-apk`** from the **Artifacts** section, unzip it, and install `hexavora-debug.apk` on Android devices.

### Optional: Signed Release APK (for Play Store later)
Add these four **Repository Secrets** in **Settings → Secrets and variables → Actions → Secrets**:
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

When all four exist, the workflow also uploads `hexavora-release-apk`.

---

## Step 3: Install on PC (Windows / macOS)

1. Open your live hosted URL from Step 1 in **Google Chrome** or **Microsoft Edge**.
2. Click **Install Hexavora** in the address bar (or the in-app **Get App** button).
3. Hexavora opens in its own standalone desktop window with its icon and offline cache.

All Bedrock & Java 3D voxelizing, 7-style terrain building, gallery previews, and `.mcpack` / `.zip` exporters run locally inside both the Android APK and PC desktop app.
