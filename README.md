<!-- @format -->

# Pomodoro Jehah

Aplikasi Pomodoro modern dengan tampilan **cyberdeck glassmorphism**, dibangun menggunakan **React + TypeScript + Vite + Tailwind CSS**.

Fokus utama proyek ini adalah pengalaman pengguna yang cepat, visual yang premium, dan alur kerja fokus yang praktis.

## ✨ Fitur Utama

- **3 mode timer**: Pomodoro, Short Break, Long Break
- **Cycle tracking** menuju long break (mis. setiap 4 pomodoro)
- **Auto start next session** (opsional)
- **Sound notification** saat sesi selesai
- **Keyboard shortcuts** untuk kontrol cepat
- **Persisted settings** via `localStorage`
- **Responsive UI** untuk desktop dan mobile

## 🧱 Tech Stack

- **React 19**
- **TypeScript 5**
- **Vite 7**
- **Tailwind CSS 4** (`@tailwindcss/vite`)
- **ESLint 9**

## 🚀 Quick Start

### 1) Prasyarat

- Node.js `>= 18`
- npm (disarankan versi terbaru)

### 2) Install dependency

```bash
npm install
```

### 3) Jalankan development server

```bash
npm run dev
```

Aplikasi akan tersedia secara default di `http://localhost:5173`.

## 📜 Available Scripts

- `npm run dev` — menjalankan app di mode development
- `npm run build` — compile TypeScript dan build produksi
- `npm run preview` — preview hasil build produksi
- `npm run lint` — menjalankan pemeriksaan linting

## ⌨️ Keyboard Shortcuts

- `Space` — Start / Pause timer
- `R` — Reset timer saat ini
- `1` — Pindah ke mode Pomodoro
- `2` — Pindah ke mode Short Break
- `3` — Pindah ke mode Long Break

## ⚙️ Konfigurasi Timer

Pengguna dapat menyesuaikan:

- Durasi `Pomodoro`
- Durasi `Short Break`
- Durasi `Long Break`
- Frekuensi long break (`Long break every X Pomodoro`)
- `Auto start next`
- `Sound`

Semua konfigurasi tersimpan otomatis di browser (`localStorage`) dengan key:

- `pomodoro_settings_v1`

## 📁 Struktur Proyek

```text
pomodoro-jehah/
├─ public/
├─ src/
│  ├─ App.tsx        # Core UI + timer logic
│  ├─ index.css      # Tailwind entry
│  ├─ main.tsx       # React app bootstrap
│  └─ assets/
├─ index.html
├─ vite.config.ts
├─ tsconfig*.json
└─ eslint.config.js
```

## 🧪 Quality Check

Sebelum deploy, jalankan:

```bash
npm run lint
npm run build
```

## 📌 Catatan

- Proyek ini menggunakan arsitektur single-page app.
- Tidak ada backend; seluruh state pengguna disimpan lokal di browser.

## 👤 Author

Made by **Jehah**.
