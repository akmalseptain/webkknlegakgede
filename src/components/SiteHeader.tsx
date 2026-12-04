"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { trapModalFocus } from "@/lib/focus-trap";
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  subscribeStore,
  toggleThemeMode,
} from "@/lib/local-store";
import { CloseIcon, MenuIcon, MoonIcon, SunIcon } from "./Icons";
import styles from "./KknPortal.module.css";

const NAV_ITEMS = [
  { href: "#wilayah", label: "Wilayah RW" },
  { href: "#tim", label: "Struktur Tim" },
  { href: "#jadwal", label: "Jadwal Kelas" },
  { href: "#dokumentasi", label: "Dokumentasi" },
] as const;

export function SiteHeader({
  onAnnounce,
}: {
  onAnnounce: (message: string) => void;
}) {
  const theme = useSyncExternalStore(
    subscribeStore,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    try {
      const saved = localStorage.getItem("kkn-theme");
      if (saved === "light" || saved === "dark") {
        document.documentElement.setAttribute("data-theme", saved);
      }
    } catch {
      // Ignore storage access errors.
    }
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
      <header className={styles.header}>
        <div className={`${styles.container} ${styles.headerInner}`}>
          <a href="#main-content" className={styles.brandMark}>
            <span className={styles.brandCode}>KKN 03 · Lebakgede</span>
            <span className={styles.brandSub}>Cakupan RW 08 sampai RW 11</span>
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
                {theme === "dark" ? "Mode Terang" : "Mode Gelap"}
              </span>
            </button>

            <button
              ref={menuButtonRef}
              type="button"
              className={styles.mobileMenuButton}
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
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
              <span className={styles.drawerTitle}>Navigasi KKN 03</span>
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
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
