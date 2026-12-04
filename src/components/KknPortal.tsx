"use client";

import { useEffect, useState } from "react";
import {
  type DriveManifest,
  type RwCode,
  TEAM_MEMBERS,
  type TeamMember,
} from "@/data/kkn-data";
import { initPortalSqlite } from "@/lib/local-store";
import { CourseScheduleSection } from "./CourseScheduleSection";
import { DocumentationHub } from "./DocumentationHub";
import { EditorialSpecsSection } from "./EditorialSpecsSection";
import { FieldOperationsHub } from "./FieldOperationsHub";
import { HeroSection } from "./HeroSection";
import styles from "./KknPortal.module.css";
import { MemberModal } from "./MemberModal";
import { ProgramManifestoSection } from "./ProgramManifestoSection";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { TeamDirectory } from "./TeamDirectory";
import { UnikomAsciiSection } from "./UnikomAsciiSection";
import { WasteEducationSection } from "./WasteEducationSection";
import { WilayahExplorer } from "./WilayahExplorer";

export function KknPortal({
  initialManifest,
}: {
  initialManifest: DriveManifest;
}) {
  const [manifest, setManifest] = useState<DriveManifest>(initialManifest);
  const [selectedRw, setSelectedRw] = useState<RwCode>("RW 08");
  const [scheduleRwFilter, setScheduleRwFilter] = useState<"Semua" | RwCode>(
    "Semua",
  );
  const [activeMember, setActiveMember] = useState<TeamMember | null>(null);
  const [motionPaused, setMotionPaused] = useState(false);
  useEffect(() => {
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    const lowEnd =
      (nav.hardwareConcurrency ?? 8) <= 4 ||
      (nav.deviceMemory ?? 8) <= 4 ||
      nav.connection?.saveData === true;
    if (lowEnd) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- deteksi perangkat hanya tersedia di browser
      setMotionPaused(true);
    }
  }, []);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  useEffect(() => {
    void initPortalSqlite();
  }, []);

  function handleInspectMemberById(memberId: string) {
    const found = TEAM_MEMBERS.find((member) => member.id === memberId) ?? null;
    setActiveMember(found);
  }

  function handleJumpToSchedule(rw: RwCode) {
    setScheduleRwFilter(rw);
    setLiveAnnouncement(`Agenda lapangan disaring untuk ${rw}.`);
    const target = document.getElementById("jadwal");
    target?.scrollIntoView();
  }

  function handleToggleMotion() {
    setMotionPaused((prev) => {
      const next = !prev;
      setLiveAnnouncement(
        next
          ? "Animasi hujan piksel hero dan logo UNIKOM dijeda."
          : "Animasi hujan piksel hero dan logo UNIKOM diputar kembali.",
      );
      return next;
    });
  }

  return (
    <div className={styles.shell}>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <SiteHeader
        onAnnounce={setLiveAnnouncement}
        motionPaused={motionPaused}
        onToggleMotion={handleToggleMotion}
      />

      <main id="main-content" tabIndex={-1} className={styles.main}>
        <HeroSection
          motionPaused={motionPaused}
          onToggleMotion={handleToggleMotion}
        />

        <UnikomAsciiSection motionPaused={motionPaused} />

        <WasteEducationSection onAnnounce={setLiveAnnouncement} />

        <ProgramManifestoSection />

        <WilayahExplorer
          selectedRw={selectedRw}
          onSelectRw={setSelectedRw}
          onJumpToSchedule={handleJumpToSchedule}
          onInspectMember={handleInspectMemberById}
        />

        <TeamDirectory onSelectMember={setActiveMember} />

        <CourseScheduleSection
          manifest={manifest}
          onManifestUpdate={setManifest}
          activeRwFilter={scheduleRwFilter}
          onChangeRwFilter={setScheduleRwFilter}
          onAnnounce={setLiveAnnouncement}
        />

        <FieldOperationsHub onAnnounce={setLiveAnnouncement} />

        <DocumentationHub
          manifest={manifest}
          onManifestUpdate={setManifest}
          onAnnounce={setLiveAnnouncement}
        />

        <EditorialSpecsSection manifest={manifest} />
      </main>

      <SiteFooter />

      <MemberModal
        member={activeMember}
        onClose={() => setActiveMember(null)}
      />
    </div>
  );
}
