"use client";

import { useMemo, useState } from "react";
import {
  TEAM_MEMBERS,
  type RoleCategory,
  type TeamMember,
} from "@/data/kkn-data";
import {
  CloseIcon,
  ExternalArrowIcon,
  InstagramIcon,
  SearchIcon,
} from "./Icons";
import styles from "./KknPortal.module.css";
import { PixelMemberAvatar } from "./PixelMemberAvatar";

type FilterValue = "semua" | RoleCategory;

const FILTERS: { value: FilterValue; label: string }[] = [
  { value: "semua", label: "Semua (11)" },
  { value: "inti", label: "Pengurus Inti" },
  { value: "rw", label: "Penanggung Jawab RW" },
  { value: "administrasi", label: "Sekretaris & Bendahara" },
  { value: "media-humas", label: "PDD & Humas" },
  { value: "anggota", label: "Anggota" },
];

interface TeamDirectoryProps {
  onSelectMember: (member: TeamMember) => void;
}

export function TeamDirectory({ onSelectMember }: TeamDirectoryProps) {
  const [filter, setFilter] = useState<FilterValue>("semua");
  const [query, setQuery] = useState("");

  const normalizedQuery = query.trim().toLowerCase();

  const filteredMembers = useMemo(() => {
    return TEAM_MEMBERS.filter((member) => {
      const matchesCategory =
        filter === "semua" || member.categories.includes(filter);
      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;

      const haystack = [
        member.name,
        member.primaryRole,
        member.secondaryRole ?? "",
        member.rwCoverage ?? "",
        member.instagram ? `@${member.instagram}` : "",
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [filter, normalizedQuery]);

  const showTieredView = filter === "semua" && normalizedQuery === "";
  const leaders = showTieredView
    ? filteredMembers.filter((m) => m.id === "revan" || m.id === "abdul")
    : [];
  const otherMembers = showTieredView
    ? filteredMembers.filter((m) => m.id !== "revan" && m.id !== "abdul")
    : filteredMembers;

  function renderMemberButton(member: TeamMember, isLeaderCard: boolean) {
    return (
      <article
        key={member.id}
        className={`${styles.memberCardShell} ${
          isLeaderCard ? styles.leaderCardBtn : ""
        }`}
      >
        <button
          type="button"
          onClick={() => onSelectMember(member)}
          className={styles.memberCardBodyBtn}
        >
          <div className={styles.memberTop}>
            <PixelMemberAvatar
              memberId={member.id}
              initials={member.initials}
              isLeader={isLeaderCard}
              size={48}
            />
            <div className={styles.memberIdentity}>
              <span className={styles.memberName}>{member.name}</span>
              <span className={styles.memberRole}>{member.primaryRole}</span>
            </div>
          </div>

          <p className={styles.memberSummary}>{member.summary}</p>

          <div className={styles.memberMetaRow}>
            {member.secondaryRole ? (
              <span className={styles.roleTag}>{member.secondaryRole}</span>
            ) : (
              <span className={styles.roleTag}>
                {member.rwCoverage ?? "Divisi Kelompok 3"}
              </span>
            )}
            <span className={styles.memberDetailHint}>Buka profil</span>
          </div>
        </button>

        {member.instagram && (
          <div className={styles.memberSocialRow}>
            <a
              href={`https://www.instagram.com/${member.instagram}/`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.instagramLink}
              aria-label={`Instagram ${member.name} @${member.instagram}`}
            >
              <InstagramIcon />
              <span>@{member.instagram}</span>
              <ExternalArrowIcon />
            </a>
          </div>
        )}
      </article>
    );
  }

  return (
    <section
      id="tim"
      className={styles.evasionSection}
      aria-labelledby="tim-heading"
    >
      <div className={styles.evasionContainer}>
        <div className={styles.leftSectionHeader}>
          <h2 id="tim-heading" className={styles.leftSectionTitle}>
            Struktur Tim
          </h2>
          <p className={styles.leftSectionSubtitle}>
            Susunan pengurus inti, penanggung jawab RW 08 sampai RW 11, PDD,
            serta Humas Kelompok 3 dengan kartu profil piksel dan avatar 8-bit.
          </p>
        </div>

        <div className={styles.toolbar}>
          <div
            className={styles.filterGroup}
            role="group"
            aria-label="Filter peran anggota"
          >
            {FILTERS.map((item) => {
              const active = filter === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(item.value)}
                  className={`${styles.filterChip} ${
                    active ? styles.filterChipActive : ""
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className={styles.searchFieldWrap}>
            <label htmlFor="team-search-input" className={styles.fieldLabel}>
              Cari nama, jabatan, RW, atau Instagram
            </label>
            <div className={styles.searchInputGroup}>
              <SearchIcon className={styles.searchIcon} />
              <input
                id="team-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari: Refan, @akmalseptain, RW 08"
                className={`${styles.textInput} ${styles.searchInput}`}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className={styles.clearSearchBtn}
                  aria-label="Hapus kata kunci pencarian"
                >
                  <CloseIcon />
                </button>
              )}
            </div>
          </div>
        </div>

        {filteredMembers.length === 0 ? (
          <div className={styles.stateBox} role="status">
            <h3 className={styles.stateTitle}>
              Tidak ada anggota yang cocok dengan pencarian
            </h3>
            <p className={styles.stateDesc}>
              Kata kunci &ldquo;{query.trim()}&rdquo; pada kategori yang dipilih
              tidak menemukan nama atau peran di Kelompok 3.
            </p>
            <div className={styles.stateActions}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => {
                  setFilter("semua");
                  setQuery("");
                }}
              >
                Tampilkan seluruh anggota
              </button>
            </div>
          </div>
        ) : (
          <>
            {leaders.length > 0 && (
              <div
                className={styles.leadershipBand}
                aria-label="Pimpinan kelompok"
              >
                {leaders.map((leader) => renderMemberButton(leader, true))}
              </div>
            )}

            <div className={styles.memberGrid}>
              {otherMembers.map((member) => renderMemberButton(member, false))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
