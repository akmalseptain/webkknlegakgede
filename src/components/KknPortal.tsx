"use client";

import { useState } from "react";
import {
  type DriveManifest,
  type RwCode,
  TEAM_MEMBERS,
  type TeamMember,
} from "@/data/kkn-data";
import { DocumentationHub } from "./DocumentationHub";
import { HeroSection } from "./HeroSection";
import styles from "./KknPortal.module.css";
import { MemberModal } from "./MemberModal";
import { ScheduleHub } from "./ScheduleHub";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { TeamDirectory } from "./TeamDirectory";
import { WilayahExplorer } from "./WilayahExplorer";

export function KknPortal({
  initialManifest,
}: {
  initialManifest: DriveManifest;
}) {
  const [selectedRw, setSelectedRw] = useState<RwCode>("RW 08");
  const [scheduleRwFilter, setScheduleRwFilter] = useState<"Semua" | RwCode>(
    "Semua"
  );
  const [activeMember, setActiveMember] = useState<TeamMember | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  function handleInspectMemberById(memberId: string) {
    const found = TEAM_MEMBERS.find((member) => member.id === memberId) ?? null;
    setActiveMember(found);
  }

  function handleJumpToSchedule(rw: RwCode) {
    setScheduleRwFilter(rw);
    setLiveAnnouncement(`Jadwal disaring untuk ${rw}.`);
    const target = document.getElementById("jadwal");
    target?.scrollIntoView();
  }

  return (
    <div className={styles.shell}>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <SiteHeader onAnnounce={setLiveAnnouncement} />

      <main id="main-content" tabIndex={-1} className={styles.main}>
        <HeroSection
          selectedRw={selectedRw}
          onSelectRw={setSelectedRw}
          onInspectPj={handleInspectMemberById}
        />

        <WilayahExplorer
          selectedRw={selectedRw}
          onSelectRw={setSelectedRw}
          onJumpToSchedule={handleJumpToSchedule}
          onInspectMember={handleInspectMemberById}
        />

        <TeamDirectory onSelectMember={setActiveMember} />

        <ScheduleHub
          initialManifest={initialManifest}
          activeRwFilter={scheduleRwFilter}
          onChangeRwFilter={setScheduleRwFilter}
          onAnnounce={setLiveAnnouncement}
        />

        <DocumentationHub
          manifest={initialManifest}
          onAnnounce={setLiveAnnouncement}
        />
      </main>

      <SiteFooter />

      <MemberModal
        member={activeMember}
        onClose={() => setActiveMember(null)}
      />
    </div>
  );
}
