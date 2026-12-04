"use client";

import { useEffect, useRef } from "react";
import { DRIVE_FOLDERS, type TeamMember } from "@/data/kkn-data";
import { trapModalFocus } from "@/lib/focus-trap";
import {
  CloseIcon,
  ExternalArrowIcon,
  FolderIcon,
  InstagramIcon,
} from "./Icons";
import styles from "./KknPortal.module.css";
import { PixelMemberAvatar } from "./PixelMemberAvatar";

interface MemberModalProps {
  member: TeamMember | null;
  onClose: () => void;
}

export function MemberModal({ member, onClose }: MemberModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!member || !dialogRef.current) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const release = trapModalFocus(dialogRef.current, onClose);
    return () => {
      release();
      previouslyFocused?.focus();
    };
  }, [member, onClose]);

  if (!member) return null;

  const isLeader = member.id === "revan" || member.id === "abdul";
  const isPdd = member.id === "akmal";
  const isSekretaris = member.primaryRole === "Sekretaris";
  const folderTarget = isPdd
    ? DRIVE_FOLDERS.dokumentasi
    : isSekretaris
      ? DRIVE_FOLDERS.jadwalKelas
      : DRIVE_FOLDERS.root;

  return (
    <div
      className={styles.modalBackdrop}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-modal-title"
        className={`${styles.modalDialog} ${styles.modalDialogPixel}`}
      >
        <div className={styles.pixelModalBar}>
          <div className={styles.pixelModalTitleWrap}>
            <span className={styles.pixelSquareAccent} aria-hidden="true" />
            <span className={styles.pixelModalTitleLabel}>
              PROFIL ANGGOTA · {member.initials}
            </span>
          </div>
          <button
            type="button"
            className={styles.iconCloseBtn}
            onClick={onClose}
            aria-label={`Tutup detail ${member.name}`}
          >
            <CloseIcon />
          </button>
        </div>

        <div className={styles.pixelModalBody}>
          <div className={styles.modalHeader}>
            <div className={styles.memberTop}>
              <PixelMemberAvatar
                memberId={member.id}
                initials={member.initials}
                isLeader={isLeader}
                size={64}
              />
              <div className={styles.memberIdentity}>
                <h3 id="member-modal-title" className={styles.memberNameModal}>
                  {member.name}
                </h3>
                <p className={styles.memberRole}>{member.primaryRole}</p>
              </div>
            </div>
          </div>

          {member.secondaryRole && (
            <div>
              <span className={styles.roleTag}>
                Peran ganda: {member.secondaryRole}
              </span>
            </div>
          )}

          <p className={styles.modalSummaryText}>{member.summary}</p>

          <div>
            <p className={styles.matrixLabel}>Alur Koordinasi Utama</p>
            <ul className={styles.modalCoordList}>
              {member.coordinationWith.map((partner) => (
                <li key={partner}>{partner}</li>
              ))}
            </ul>
          </div>

          <div className={styles.previewActions}>
            <a
              href={folderTarget.url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.primaryBtn}
            >
              <FolderIcon />
              <span>Buka Folder {folderTarget.name}</span>
              <ExternalArrowIcon />
            </a>
            {member.instagram && (
              <a
                href={`https://www.instagram.com/${member.instagram}/`}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.instagramLink}
              >
                <InstagramIcon />
                <span>@{member.instagram}</span>
                <ExternalArrowIcon />
              </a>
            )}
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={onClose}
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
