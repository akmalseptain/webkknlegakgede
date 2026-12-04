"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { DRIVE_FOLDERS } from "@/data/kkn-data";
import { trapModalFocus } from "@/lib/focus-trap";
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  subscribeStore,
  toggleThemeMode,
} from "@/lib/local-store";
import {
  CloseIcon,
  MenuIcon,
  MoonIcon,
  PauseIcon,
  PlayIcon,
  SunIcon,
} from "./Icons";
import styles from "./KknPortal.module.css";

const NAV_ITEMS = [
  { href: "#edukasi", label: "Edukasi" },
  { href: "#kuliah", label: "Kuliah" },
  { href: "#operasional", label: "Operasional" },
  { href: "#wilayah", label: "Wilayah" },
  { href: "#dokumentasi", label: "Dokumentasi" },
] as const;

export function SiteHeader({
  onAnnounce,
  motionPaused,
  onToggleMotion,
}: {
  onAnnounce: (message: string) => void;
  motionPaused: boolean;
  onToggleMotion: () => void;
}) {
  const theme = useSyncExternalStore(
    subscribeStore,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    try {
      const saved = localStorage.getItem("kkn-theme");
      if (saved === "light" || saved === "dark") {
        document.documentElement.setAttribute("data-theme", saved);
      }
    } catch {
      // Storage access may be restricted in private sessions.
    }
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen || !drawerRef.current) return;
    const triggerEl = menuButtonRef.current;
    const release = trapModalFocus(drawerRef.current, () => setMenuOpen(false));
    return () => {
      release();
      triggerEl?.focus();
    };
  }, [menuOpen]);

  function handleThemeToggle() {
    const next = toggleThemeMode();
    onAnnounce(
      next === "dark"
        ? "Tema berubah ke Mode Gelap."
        : "Tema berubah ke Mode Terang."
    );
  }

  return (
    <>
      <header
        className={`${styles.floatingHeader} ${
          isScrolled ? styles.floatingHeaderScrolled : ""
        }`}
      >
        <div className={styles.floatingHeaderInner}>
          <a href="#main-content" className={styles.brandMark}>
            <span>KKN 03 Lebakgede</span>
          </a>

          <nav className={styles.desktopNav} aria-label="Navigasi utama">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href} className={styles.navLink}>
                {item.label}
              </a>
            ))}
          </nav>

          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.headerIconBtn}
              onClick={onToggleMotion}
              aria-pressed={motionPaused}
              aria-label={
                motionPaused
                  ? "Putar hujan piksel hero dan animasi"
                  : "Jeda hujan piksel hero dan animasi"
              }
            >
              {motionPaused ? <PlayIcon /> : <PauseIcon />}
            </button>

            <button
              type="button"
              className={styles.themeButton}
              onClick={handleThemeToggle}
              aria-pressed={theme === "dark"}
              aria-label={
                theme === "dark"
                  ? "Ubah ke mode terang"
                  : "Ubah ke mode gelap"
              }
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
              <span className={styles.themeLabel}>
                {theme === "dark" ? "Terang" : "Gelap"}
              </span>
            </button>

            <a
              href={DRIVE_FOLDERS.root.url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.headerCtaBtn}
            >
              Buka Drive
            </a>

            <button
              ref={menuButtonRef}
              type="button"
              className={styles.mobileMenuButton}
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label="Menu"
            >
              <MenuIcon />
              <span>Menu</span>
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          className={styles.drawerBackdrop}
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMenuOpen(false);
          }}
        >
          <div
            ref={drawerRef}
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
            className={styles.mobileDrawer}
          >
            <div className={styles.drawerHeader}>
              <span className={styles.drawerTitle}>
                <span>KKN 03 Lebakgede</span>
              </span>
              <button
                type="button"
                className={styles.iconCloseBtn}
                onClick={() => setMenuOpen(false)}
                aria-label="Tutup menu navigasi"
              >
                <CloseIcon />
              </button>
            </div>

            <nav className={styles.drawerNav} aria-label="Menu ponsel">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className={styles.drawerLink}
                  onClick={() => setMenuOpen(false)}
                >
                  <span>{item.label}</span>
                  <span aria-hidden="true">#</span>
                </a>
              ))}
              <a
                href={DRIVE_FOLDERS.root.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.drawerPrimaryLink}
                onClick={() => setMenuOpen(false)}
              >
                Buka Drive Kebutuhan
              </a>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
