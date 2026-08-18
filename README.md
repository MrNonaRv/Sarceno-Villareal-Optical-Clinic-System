<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Sarceno-Villareal Optical Clinic System

Comprehensive optical clinic appointment booking and patient management system.

## 🚀 Deploy to Vercel

This app is configured for 1-click deployment on **Vercel** with full client-side routing support via `vercel.json`.

### Option 1: Deploy via GitHub (Recommended)
1. In Google AI Studio, click the **Settings / Export** menu in the top-right and select **Export to GitHub** (or download as ZIP and push to GitHub).
2. Go to [vercel.com](https://vercel.com) and log in.
3. Click **"Add New..."** > **"Project"**.
4. Import your GitHub repository.
5. Vercel will automatically detect **Vite**:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
6. Click **Deploy**.

### Option 2: Deploy via Vercel CLI
```bash
npm i -g vercel
vercel
```

---

## 💻 Run Locally

**Prerequisites:** Node.js 18+

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start development server:
   ```bash
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   ```

