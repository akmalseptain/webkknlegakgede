"use client";

import { useRef } from "react";
import { RW_ZONES, type RwCode } from "@/data/kkn-data";
import styles from "./KknPortal.module.css";

interface WilayahExplorerProps {
  selectedRw: RwCode;
  onSelectRw: (rw: RwCode) => void;
  onJumpToSchedule: (rw: RwCode) => void;
  onInspectMember: (memberId: string) => void;
}

export function WilayahExplorer({
  selectedRw,
  onSelectRw,
  onJumpToSchedule,
  onInspectMember,
}: WilayahExplorerProps) {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeZone =
    RW_ZONES.find((zone) => zone.code === selectedRw) ?? RW_ZONES[0];

  function handleTabKeydown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) {
    let nextIndex = index;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % RW_ZONES.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + RW_ZONES.length) % RW_ZONES.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = RW_ZONES.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    onSelectRw(RW_ZONES[nextIndex].code);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <section
      id="wilayah"
      className={styles.sectionAlt}
      aria-labelledby="wilayah-heading"
    >
      <div className={styles.container}>
        <div className={styles.sectionHeader}>
          <p className={styles.sectionEyebrow}>Peta Koordinasi Lapangan</p>
          <h2 id="wilayah-heading" className={styles.sectionTitle}>
            Pembagian Wilayah RW 08 hingga RW 11
          </h2>
          <p className={styles.sectionSubtitle}>
            Setiap RW memiliki satu penanggung jawab lapangan yang bekerja
            bersama Sekretaris, Bendahara, Humas, dan PDD agar penyampaian
            jadwal dan dokumentasi tetap seragam.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Pilih wilayah RW Lebakgede"
          className={styles.rwTabList}
        >
          {RW_ZONES.map((zone, index) => {
            const isSelected = zone.code === selectedRw;
            return (
              <button
                key={zone.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${zone.id}`}
                aria-selected={isSelected}
                aria-controls={`panel-${zone.id}`}
                tabIndex={isSelected ? 0 : -1}
                className={styles.rwTab}
                onClick={() => onSelectRw(zone.code)}
                onKeyDown={(e) => handleTabKeydown(e, index)}
              >
                <span>{zone.code}</span>
                <span>({zone.pjName})</span>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`panel-${activeZone.id}`}
          aria-labelledby={`tab-${activeZone.id}`}
          className={styles.dossierPanel}
        >
          <div className={styles.dossierLead}>
            <div>
              <h3 className={styles.dossierHeading}>
                Koordinasi {activeZone.code}
              </h3>
              <p className={styles.dossierPjLine}>
                Penanggung Jawab: {activeZone.pjName}
                {activeZone.pjExtraRole
                  ? ` (${activeZone.pjExtraRole})`
                  : ""}
              </p>
              <p className={styles.dossierFocus}>{activeZone.focusNote}</p>
            </div>

            <div className={styles.previewActions}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => onInspectMember(activeZone.pjMemberId)}
              >
                Profil PJ {activeZone.pjName}
              </button>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => onJumpToSchedule(activeZone.code)}
              >
                Filter Jadwal {activeZone.shortLabel}
              </button>
            </div>
          </div>

          <div className={styles.dossierMatrix}>
            {activeZone.supportRoles.map((item) => (
              <div key={item.label} className={styles.matrixCell}>
                <p className={styles.matrixLabel}>{item.label}</p>
                <p className={styles.matrixMembers}>{item.members}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
