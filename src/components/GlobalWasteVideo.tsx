"use client";

import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon, RefreshIcon } from "./Icons";
import styles from "./KknPortal.module.css";

interface Scene {
  kicker: string;
  big: string;
  unit: string;
  irony: string;
  source: string;
  blocks: number;
  tone: "calm" | "warn" | "alarm";
}

const SCENE_SECONDS = 6;

const SCENES: Scene[] = [
  {
    kicker: "Selamat datang di Bumi",
    big: "1 planet",
    unit: "tanpa tempat sampah cadangan",
    irony:
      "Kita bilang membuang sampah. Padahal tidak ada kata jauh di planet yang cuma satu.",
    source: "Dampak Sampah Dunia",
    blocks: 2,
    tone: "calm",
  },
  {
    kicker: "Sampah kota dunia per tahun",
    big: "2,01 miliar ton",
    unit: "dihasilkan setiap tahun",
    irony:
      "Prestasi luar biasa: manusia tidak pernah kehabisan bahan untuk dibuang.",
    source: "World Bank, What a Waste 2.0",
    blocks: 10,
    tone: "calm",
  },
  {
    kicker: "Proyeksi tahun 2050",
    big: "3,40 miliar ton",
    unit: "naik sekitar 70 persen",
    irony:
      "Akhirnya ada hal yang tumbuh stabil tanpa perlu dukungan siapa pun: tumpukan sampah.",
    source: "World Bank, What a Waste 2.0",
    blocks: 17,
    tone: "warn",
  },
  {
    kicker: "Plastik yang pernah dibuat",
    big: "sekitar 9%",
    unit: "yang berhasil didaur ulang",
    irony:
      "Sisanya tidak hilang. Mereka sabar menunggu, bisa sampai ratusan tahun.",
    source: "Geyer dkk., Science Advances 2017",
    blocks: 2,
    tone: "warn",
  },
  {
    kicker: "Plastik masuk ke laut",
    big: "sekitar 8 juta ton",
    unit: "per tahun (perkiraan)",
    irony:
      "Ikan makan plastik, kita makan ikan. Ekonomi sirkular paling jujur di dunia.",
    source: "Jambeck dkk., Science 2015",
    blocks: 8,
    tone: "alarm",
  },
  {
    kicker: "Makanan yang terbuang",
    big: "sepertiga",
    unit: "dari seluruh makanan dunia",
    irony:
      "Sementara ratusan juta orang kelaparan. Efisiensi yang patut ditepuki.",
    source: "FAO",
    blocks: 7,
    tone: "alarm",
  },
  {
    kicker: "Sampah dan iklim",
    big: "sekitar 5%",
    unit: "emisi gas rumah kaca dunia",
    irony:
      "Tumpukan sampah ikut memanaskan bumi, jadi bumi punya alasan baru untuk gerah.",
    source: "World Bank, What a Waste 2.0",
    blocks: 5,
    tone: "alarm",
  },
  {
    kicker: "Sampah elektronik 2022",
    big: "62 juta ton",
    unit: "hanya sekitar 22% terdokumentasi didaur ulang",
    irony:
      "Ya, HP yang kamu pegang sekarang menonton video ini sambil menunggu giliran jadi anggotanya.",
    source: "UN Global E-waste Monitor 2024",
    blocks: 12,
    tone: "alarm",
  },
  {
    kicker: "Jadi, solusinya?",
    big: "Pilah di rumah",
    unit: "mulai dari RW 08 sampai RW 11",
    irony:
      "Sulit sekali, hanya butuh dua wadah dan sedikit niat. Silakan salahkan orang lain dulu kalau mau.",
    source: "KKN 03 Lebakgede",
    blocks: 20,
    tone: "calm",
  },
];

const TOTAL_MS = SCENES.length * SCENE_SECONDS * 1000;
const TOTAL_BLOCKS = 20;

function formatClock(ms: number): string {
  const sec = Math.floor(ms / 1000);
  const m = Math.floor(sec / 60);
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export function GlobalWasteVideo({
  onAnnounce,
}: {
  onAnnounce: (message: string) => void;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const lastTickRef = useRef(0);

  const sceneIdx = Math.min(
    SCENES.length - 1,
    Math.floor(elapsed / (SCENE_SECONDS * 1000))
  );
  const scene = SCENES[sceneIdx];
  const ended = elapsed >= TOTAL_MS;
  const running = playing && !ended;

  useEffect(() => {
    if (!running) return;
    lastTickRef.current = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;
      setElapsed((prev) => Math.min(TOTAL_MS, prev + delta));
    }, 100);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    if (!running || !voiceOn) return;
    const utter = new SpeechSynthesisUtterance(
      `${scene.kicker}. ${scene.big} ${scene.unit}. ${scene.irony}`
    );
    utter.lang = "id-ID";
    window.speechSynthesis.speak(utter);
    return () => window.speechSynthesis.cancel();
  }, [sceneIdx, running, voiceOn, scene]);

  function handleToggle() {
    if (ended) {
      setElapsed(0);
      setPlaying(true);
      onAnnounce("Video dampak sampah global diputar ulang.");
      return;
    }
    onAnnounce(playing ? "Video dijeda." : "Video dampak sampah global diputar.");
    setPlaying(!playing);
  }

  function handleSeek(event: React.ChangeEvent<HTMLInputElement>) {
    setElapsed(Number(event.target.value));
  }

  const filled = Math.round(
    scene.blocks * Math.min(1, (elapsed % (SCENE_SECONDS * 1000)) / 1500 + 0.2)
  );

  const toneClass =
    scene.tone === "alarm"
      ? styles.videoToneAlarm
      : scene.tone === "warn"
        ? styles.videoToneWarn
        : styles.videoToneCalm;

  return (
    <div className={styles.globalVideo}>
      <div
        className={`${styles.videoStage} ${toneClass}`}
        role="img"
        aria-label={`Video dampak sampah global. ${scene.kicker}: ${scene.big} ${scene.unit}. ${scene.irony}`}
      >
        <p className={styles.videoKicker}>{scene.kicker}</p>
        <p key={sceneIdx} className={styles.videoBig}>
          {scene.big}
        </p>
        <p className={styles.videoUnit}>{scene.unit}</p>

        <div className={styles.videoBlocks} aria-hidden="true">
          {Array.from({ length: TOTAL_BLOCKS }).map((_, i) => (
            <span
              key={i}
              className={
                i < filled ? styles.videoBlockOn : styles.videoBlockOff
              }
            />
          ))}
        </div>

        <p className={styles.videoIrony}>{scene.irony}</p>

        {!running && elapsed === 0 ? (
          <button
            type="button"
            className={styles.videoCenterPlay}
            onClick={handleToggle}
            aria-label="Putar video"
          >
            <PlayIcon />
            <span>Putar video</span>
          </button>
        ) : null}
      </div>

      <div className={styles.videoControls}>
        <button
          type="button"
          className={styles.asciiCtrlBtn}
          onClick={handleToggle}
          aria-label={
            ended ? "Putar ulang video" : running ? "Jeda video" : "Putar video"
          }
        >
          {ended ? <RefreshIcon /> : running ? <PauseIcon /> : <PlayIcon />}
          <span>{ended ? "Ulang" : running ? "Jeda" : "Putar"}</span>
        </button>

        <input
          type="range"
          min={0}
          max={TOTAL_MS}
          step={100}
          value={elapsed}
          onChange={handleSeek}
          className={styles.videoSeek}
          aria-label="Posisi video"
        />

        <span className={styles.videoClock}>
          {formatClock(elapsed)} / {formatClock(TOTAL_MS)}
        </span>

        <button
          type="button"
          className={styles.asciiCtrlBtn}
          onClick={() => setVoiceOn((prev) => !prev)}
          aria-pressed={voiceOn}
        >
          <span>Suara: {voiceOn ? "Hidup" : "Mati"}</span>
        </button>
      </div>

      <p className={styles.videoSource}>Sumber data: {scene.source}</p>
    </div>
  );
}
