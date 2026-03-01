/** @format */

import { useEffect, useMemo, useRef, useState } from "react";

type Mode = "pomodoro" | "short" | "long";

const MODE_LABEL: Record<Mode, string> = {
  pomodoro: "Pomodoro",
  short: "Short Break",
  long: "Long Break",
};

const DEFAULTS = {
  pomodoroMin: 25,
  shortMin: 5,
  longMin: 15,
  longEvery: 4,
  autoStartNext: false,
  sound: true,
};

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function formatTime(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${pad2(mm)}:${pad2(ss)}`;
}

function useLocalStorageState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore
    }
  }, [key, value]);

  return [value, setValue] as const;
}

function getDurationSeconds(mode: Mode, s: typeof DEFAULTS) {
  const minutes =
    mode === "pomodoro"
      ? s.pomodoroMin
      : mode === "short"
        ? s.shortMin
        : s.longMin;
  return Math.round(minutes * 60);
}

function nextMode(
  current: Mode,
  pomodorosCompleted: number,
  longEvery: number,
): Mode {
  if (current === "pomodoro") {
    const isLong =
      pomodorosCompleted > 0 && pomodorosCompleted % longEvery === 0;
    return isLong ? "long" : "short";
  }
  return "pomodoro";
}

function beep() {
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  const ctx = new AudioCtx();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "sine";
  o.frequency.value = 880;
  g.gain.value = 0.06;
  o.connect(g);
  g.connect(ctx.destination);
  o.start();
  setTimeout(() => {
    o.stop();
    ctx.close();
  }, 180);
}

export default function App() {
  const [settings, setSettings] = useLocalStorageState(
    "pomodoro_settings_v1",
    DEFAULTS,
  );

  const [mode, setMode] = useState<Mode>("pomodoro");
  const [isRunning, setIsRunning] = useState(false);
  const [pomodorosCompleted, setPomodorosCompleted] = useState(0);

  const totalSeconds = useMemo(
    () => getDurationSeconds(mode, settings),
    [mode, settings],
  );
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);

  // sync secondsLeft kalau mode/settings berubah (dan timer tidak sedang berjalan)
  useEffect(() => {
    if (!isRunning) setSecondsLeft(totalSeconds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalSeconds, mode]);

  // document title
  useEffect(() => {
    document.title = `${formatTime(secondsLeft)} • ${MODE_LABEL[mode]}`;
  }, [secondsLeft, mode]);

  // interval
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isRunning) {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      intervalRef.current = null;
      return;
    }

    const startedAt = Date.now();
    const startLeft = secondsLeft;

    intervalRef.current = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const next = startLeft - elapsed;

      setSecondsLeft(next);

      if (next <= 0) {
        setIsRunning(false);
        setSecondsLeft(0);
      }
    }, 250);

    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning]);

  useEffect(() => {
    if (secondsLeft !== 0) return;

    if (settings.sound) {
      try {
        beep();
      } catch {
        // ignore
      }
    }

    let nextPomodoros = pomodorosCompleted;

    if (mode === "pomodoro") {
      nextPomodoros = pomodorosCompleted + 1;
      setPomodorosCompleted(nextPomodoros);
    }

    const nm = nextMode(mode, nextPomodoros, settings.longEvery);
    setMode(nm);

    const nextTotal = getDurationSeconds(nm, settings);
    setSecondsLeft(nextTotal);

    if (settings.autoStartNext) {
      setIsRunning(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  // keyboard shortcuts: Space (start/pause), R (reset), 1/2/3 switch mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target && (e.target as HTMLElement).tagName === "INPUT") return;

      if (e.code === "Space") {
        e.preventDefault();
        setIsRunning((v) => !v);
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        handleReset();
      } else if (e.key === "1") {
        e.preventDefault();
        switchMode("pomodoro");
      } else if (e.key === "2") {
        e.preventDefault();
        switchMode("short");
      } else if (e.key === "3") {
        e.preventDefault();
        switchMode("long");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, isRunning, secondsLeft, settings]);

  function switchMode(m: Mode) {
    setMode(m);
    setIsRunning(false);
    setSecondsLeft(getDurationSeconds(m, settings));
  }

  function handleReset() {
    setIsRunning(false);
    setSecondsLeft(getDurationSeconds(mode, settings));
  }

  // progress ring
  const progress = totalSeconds > 0 ? 1 - secondsLeft / totalSeconds : 1;
  const radius = 88;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamp(progress, 0, 1));

  const modeTheme =
    mode === "pomodoro"
      ? {
          accentText: "text-rose-300",
          accentRing: "from-rose-400 via-orange-300 to-amber-200",
          accentButton: "from-rose-400 to-orange-300",
          glow: "shadow-rose-500/20",
          blobA: "bg-rose-500/25",
          blobB: "bg-orange-400/20",
          modeTag: "Focus",
        }
      : mode === "short"
        ? {
            accentText: "text-emerald-300",
            accentRing: "from-emerald-300 via-teal-300 to-cyan-200",
            accentButton: "from-emerald-300 to-cyan-200",
            glow: "shadow-emerald-500/20",
            blobA: "bg-emerald-500/25",
            blobB: "bg-teal-400/20",
            modeTag: "Recharge",
          }
        : {
            accentText: "text-indigo-300",
            accentRing: "from-indigo-300 via-sky-300 to-cyan-200",
            accentButton: "from-indigo-300 to-sky-200",
            glow: "shadow-indigo-500/20",
            blobA: "bg-indigo-500/25",
            blobB: "bg-sky-400/20",
            modeTag: "Deep Rest",
          };

  const nextModeLabel =
    MODE_LABEL[nextMode(mode, pomodorosCompleted || 1, settings.longEvery)];

  const cycleDone = pomodorosCompleted % settings.longEvery;
  const cyclePercent = (cycleDone / settings.longEvery) * 100;

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100">
      <div
        className={[
          "pointer-events-none absolute -top-20 -left-16 h-72 w-72 rounded-full blur-3xl",
          "animate-[pulse_8s_ease-in-out_infinite]",
          modeTheme.blobA,
        ].join(" ")}
      />
      <div
        className={[
          "pointer-events-none absolute -right-20 top-1/3 h-80 w-80 rounded-full blur-3xl",
          "animate-[pulse_10s_ease-in-out_infinite]",
          modeTheme.blobB,
        ].join(" ")}
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.09),transparent_50%)]" />

      <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/20 px-3 py-1 text-xs uppercase tracking-[0.2em] text-slate-300">
                Jehah Focus Lab
              </div>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Pomodoro Cyberdeck
              </h1>
              <p className="mt-2 text-sm text-slate-300 sm:text-base">
                Timer premium dengan ritme fokus adaptif, visual live, dan
                kontrol super cepat.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {(["pomodoro", "short", "long"] as Mode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => switchMode(m)}
                  className={[
                    "rounded-2xl border px-4 py-3 text-left text-sm transition",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30",
                    mode === m
                      ? "border-white/35 bg-white/15 shadow-lg"
                      : "border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10",
                  ].join(" ")}
                >
                  <div className="font-medium">{MODE_LABEL[m]}</div>
                  <div className="mt-1 text-xs text-slate-300">
                    {m === "pomodoro"
                      ? "Deep work"
                      : m === "short"
                        ? "Quick reset"
                        : "Recovery mode"}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </header>

        <main className="mt-6 grid gap-6 lg:grid-cols-12">
          <section
            className={[
              "relative rounded-3xl border border-white/10 bg-white/[0.045] p-5 shadow-2xl backdrop-blur-xl sm:p-7",
              "lg:col-span-8",
              modeTheme.glow,
            ].join(" ")}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span
                  className={[
                    "rounded-full border border-white/20 bg-black/20 px-3 py-1 text-xs font-medium",
                    modeTheme.accentText,
                  ].join(" ")}
                >
                  {modeTheme.modeTag}
                </span>
                <span className="rounded-full border border-white/15 bg-black/20 px-3 py-1 text-xs text-slate-300">
                  Next: {nextModeLabel}
                </span>
              </div>
              <span className="rounded-full border border-white/15 bg-black/20 px-3 py-1 text-xs text-slate-300">
                {isRunning ? "Live Session" : "Session Paused"}
              </span>
            </div>

            <div className="mt-6 grid items-center gap-6 xl:grid-cols-[1fr_auto_1fr]">
              <div className="space-y-3 rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="text-xs uppercase tracking-[0.15em] text-slate-400">
                  Progress Ring
                </div>
                <div className="text-sm text-slate-300">
                  Session ini sudah {Math.round(clamp(progress * 100, 0, 100))}%
                  selesai.
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={[
                      "h-full rounded-full bg-gradient-to-r transition-all duration-300",
                      modeTheme.accentRing,
                    ].join(" ")}
                    style={{
                      width: `${Math.round(clamp(progress * 100, 0, 100))}%`,
                    }}
                  />
                </div>
              </div>

              <div className="relative mx-auto flex items-center justify-center">
                <svg
                  width="280"
                  height="280"
                  viewBox="0 0 220 220"
                  className="drop-shadow-2xl"
                >
                  <defs>
                    <linearGradient
                      id="accent"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop
                        offset="0%"
                        stopColor="currentColor"
                        stopOpacity="1"
                      />
                      <stop
                        offset="100%"
                        stopColor="currentColor"
                        stopOpacity="0.6"
                      />
                    </linearGradient>
                  </defs>

                  <circle
                    cx="110"
                    cy="110"
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="14"
                  />
                  <circle
                    cx="110"
                    cy="110"
                    r={radius}
                    fill="none"
                    stroke="url(#accent)"
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    transform="rotate(-90 110 110)"
                    className={[
                      "text-white",
                      "transition-[stroke-dashoffset] duration-200",
                    ].join(" ")}
                  />
                </svg>

                <div className="pointer-events-none absolute h-3 w-3 -translate-y-[102px] rounded-full bg-white shadow-[0_0_24px_rgba(255,255,255,0.7)]" />

                <div className="absolute text-center">
                  <div className="text-xs uppercase tracking-[0.15em] text-slate-400">
                    {MODE_LABEL[mode]}
                  </div>
                  <div className="mt-1 text-5xl font-semibold tabular-nums tracking-tight sm:text-6xl">
                    {formatTime(secondsLeft)}
                  </div>
                  <div className="mt-2 text-sm text-slate-300">
                    Completed Pomodoro: {pomodorosCompleted}
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="text-xs uppercase tracking-[0.15em] text-slate-400">
                  Cycle Tracker
                </div>
                <div className="text-sm text-slate-300">
                  {cycleDone}/{settings.longEvery} fokus menuju long break.
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={[
                      "h-full rounded-full bg-gradient-to-r transition-all duration-300",
                      modeTheme.accentRing,
                    ].join(" ")}
                    style={{ width: `${cyclePercent}%` }}
                  />
                </div>
                <div className="flex gap-1.5 pt-1">
                  {Array.from({ length: settings.longEvery }).map((_, i) => (
                    <span
                      key={i}
                      className={[
                        "h-2.5 flex-1 rounded-full",
                        i < cycleDone ? "bg-white/80" : "bg-white/15",
                      ].join(" ")}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => setIsRunning((v) => !v)}
                className={[
                  "rounded-2xl px-7 py-3.5 text-sm font-semibold text-slate-950 transition",
                  "bg-gradient-to-br shadow-xl hover:opacity-95 active:scale-[0.99]",
                  modeTheme.accentButton,
                ].join(" ")}
              >
                {isRunning ? "Pause Session" : "Start Focus"}
              </button>

              <button
                onClick={handleReset}
                className="rounded-2xl border border-white/15 bg-white/10 px-7 py-3.5 text-sm font-semibold transition hover:bg-white/15"
              >
                Reset Timer
              </button>
            </div>

            <div className="mt-4 text-center text-xs text-slate-400">
              Shortcut cepat: Space (start/pause), R (reset), 1/2/3 (ganti mode)
            </div>
          </section>

          <aside className="rounded-3xl border border-white/10 bg-white/[0.045] p-5 shadow-xl backdrop-blur-xl lg:col-span-4 sm:p-6">
            <h2 className="text-xl font-semibold">Control Deck</h2>
            <p className="mt-1 text-sm text-slate-300">
              Semua setting tersimpan otomatis di localStorage.
            </p>

            <div className="mt-5 space-y-4">
              <SettingNumber
                label="Pomodoro (min)"
                value={settings.pomodoroMin}
                min={1}
                max={180}
                onChange={(v) => setSettings((s) => ({ ...s, pomodoroMin: v }))}
              />
              <SettingNumber
                label="Short break (min)"
                value={settings.shortMin}
                min={1}
                max={60}
                onChange={(v) => setSettings((s) => ({ ...s, shortMin: v }))}
              />
              <SettingNumber
                label="Long break (min)"
                value={settings.longMin}
                min={1}
                max={120}
                onChange={(v) => setSettings((s) => ({ ...s, longMin: v }))}
              />
              <SettingNumber
                label="Long break every"
                hint="Long break muncul setiap X pomodoro"
                value={settings.longEvery}
                min={2}
                max={10}
                onChange={(v) => setSettings((s) => ({ ...s, longEvery: v }))}
              />

              <Toggle
                label="Auto start next"
                value={settings.autoStartNext}
                onChange={(v) =>
                  setSettings((s) => ({ ...s, autoStartNext: v }))
                }
              />
              <Toggle
                label="Sound"
                value={settings.sound}
                onChange={(v) => setSettings((s) => ({ ...s, sound: v }))}
              />
            </div>

            <div className="mt-6 rounded-2xl border border-white/10 bg-black/25 p-4 text-sm text-slate-300">
              <div className="text-xs uppercase tracking-[0.14em] text-slate-400">
                Hotkeys
              </div>
              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span>Start / Pause</span>
                  <kbd className="rounded-md border border-white/20 bg-black/40 px-2 py-0.5 text-xs">
                    Space
                  </kbd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span>Reset</span>
                  <kbd className="rounded-md border border-white/20 bg-black/40 px-2 py-0.5 text-xs">
                    R
                  </kbd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span>Switch mode</span>
                  <kbd className="rounded-md border border-white/20 bg-black/40 px-2 py-0.5 text-xs">
                    1 / 2 / 3
                  </kbd>
                </div>
              </div>
            </div>
          </aside>
        </main>

        <footer className="mt-8 text-center text-xs text-slate-500">
          Crafted for deep work by Jehah.
        </footer>
      </div>
    </div>
  );
}

function SettingNumber(props: {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const { label, hint, value, min, max, onChange } = props;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <div className="text-sm font-medium">{label}</div>
          {hint ? <div className="text-xs text-slate-400">{hint}</div> : null}
        </div>
        <div className="text-xs text-slate-400">
          {min}–{max}
        </div>
      </div>

      <div className="mt-2 flex items-center gap-3">
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          onChange={(e) =>
            onChange(clamp(Number(e.target.value || 0), min, max))
          }
          className="w-28 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm outline-none focus:border-white/20"
        />
        <input
          type="range"
          value={value}
          min={min}
          max={max}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full accent-white"
        />
      </div>
    </div>
  );
}

function Toggle(props: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const { label, value, onChange } = props;

  return (
    <button
      onClick={() => onChange(!value)}
      className="w-full rounded-2xl border border-white/10 bg-black/20 p-3 text-left hover:bg-black/30 transition"
    >
      <div className="flex items-center justify-between">
        <div className="text-sm font-medium">{label}</div>
        <div
          className={[
            "h-6 w-11 rounded-full p-1 transition",
            value ? "bg-white/30" : "bg-white/10",
          ].join(" ")}
        >
          <div
            className={[
              "h-4 w-4 rounded-full bg-white transition",
              value ? "translate-x-5" : "translate-x-0",
            ].join(" ")}
          />
        </div>
      </div>
    </button>
  );
}
