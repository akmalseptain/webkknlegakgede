"use client";

import { useState } from "react";
import {
  WASTE_CATEGORIES,
  WASTE_SORTING_SCENARIOS,
  type WasteCategoryId,
} from "@/data/kkn-data";
import styles from "./KknPortal.module.css";

interface WasteEducationSectionProps {
  onAnnounce: (message: string) => void;
}

const OPTION_LETTERS: Record<WasteCategoryId, string> = {
  organik: "A",
  anorganik: "B",
  b3: "C",
  residu: "D",
};

export function WasteEducationSection({
  onAnnounce,
}: WasteEducationSectionProps) {
  const [selectedGuideId, setSelectedGuideId] =
    useState<WasteCategoryId>("organik");
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, WasteCategoryId>>({});
  const [quizCompleted, setQuizCompleted] = useState(false);

  const activeCategory =
    WASTE_CATEGORIES.find((cat) => cat.id === selectedGuideId) ??
    WASTE_CATEGORIES[0];

  const currentScenario = WASTE_SORTING_SCENARIOS[scenarioIdx];
  const pickedAnswer = answers[currentScenario.id];
  const isCorrect = pickedAnswer === currentScenario.answer;
  const answerCategoryInfo = WASTE_CATEGORIES.find(
    (cat) => cat.id === currentScenario.answer
  );

  const totalAnswered = Object.keys(answers).length;
  const totalCorrect = WASTE_SORTING_SCENARIOS.filter(
    (item) => answers[item.id] === item.answer
  ).length;

  function handleSelectOption(categoryId: WasteCategoryId) {
    if (answers[currentScenario.id]) return;
    setAnswers((prev) => ({
      ...prev,
      [currentScenario.id]: categoryId,
    }));
    const correct = categoryId === currentScenario.answer;
    onAnnounce(
      correct
        ? `Benar! ${currentScenario.explanation}`
        : `Kurang tepat. Jawaban yang sesuai adalah ${answerCategoryInfo?.shortLabel ?? currentScenario.answer}.`
    );
  }

  function handleNextScenario() {
    if (scenarioIdx + 1 < WASTE_SORTING_SCENARIOS.length) {
      setScenarioIdx((idx) => idx + 1);
    } else {
      setQuizCompleted(true);
      onAnnounce(
        `Simulasi selesai. Skor Anda ${totalCorrect} dari ${WASTE_SORTING_SCENARIOS.length} soal.`
      );
    }
  }

  function handleResetSimulation() {
    setAnswers({});
    setScenarioIdx(0);
    setQuizCompleted(false);
    onAnnounce("Simulasi pilah sampah dimulai ulang.");
  }

  return (
    <section
      id="edukasi"
      className={styles.sectionAlt}
      aria-labelledby="edukasi-heading"
    >
      <div className={styles.container}>
        <div className={styles.sectionHeaderRow}>
          <div className={styles.sectionHeader}>
            <p className={styles.sectionEyebrow}>
              Modul 01 · Edukasi Sampah Warga
            </p>
            <h2 id="edukasi-heading" className={styles.sectionTitle}>
              Pembelajaran Interaktif Pilah Sampah
            </h2>
            <p className={styles.sectionSubtitle}>
              Panduan praktis 4 kategori sampah rumah tangga beserta simulasi
              latihan untuk pendampingan warga RW 08 hingga RW 11 Kelurahan
              Lebakgede.
            </p>
          </div>

          <div className={styles.scoreSummaryBox}>
            <span className={styles.scoreLabel}>Skor Latihan Sesi Ini</span>
            <strong className={styles.scoreValue}>
              {totalCorrect} / {WASTE_SORTING_SCENARIOS.length} Benar
            </strong>
          </div>
        </div>

        <div className={styles.wasteEduGrid}>
          {/* Guide 4 Kategori */}
          <div className={styles.surfacePanel}>
            <h3 className={styles.panelHeading}>
              Panduan 4 Kategori Sampah Rumah Tangga
            </h3>
            <p className={styles.panelLead}>
              Pilih jenis sampah untuk melihat contoh benda serta cara
              penanganan yang aman di rumah.
            </p>

            <div
              role="tablist"
              aria-label="Pilih kategori panduan sampah"
              className={styles.categoryTabRow}
            >
              {WASTE_CATEGORIES.map((category) => {
                const isSelected = category.id === selectedGuideId;
                return (
                  <button
                    key={category.id}
                    type="button"
                    role="tab"
                    id={`guide-tab-${category.id}`}
                    aria-selected={isSelected}
                    aria-controls={`guide-panel-${category.id}`}
                    onClick={() => setSelectedGuideId(category.id)}
                    className={`${styles.filterChip} ${
                      isSelected ? styles.filterChipActive : ""
                    }`}
                  >
                    {category.shortLabel}
                  </button>
                );
              })}
            </div>

            <div
              role="tabpanel"
              id={`guide-panel-${activeCategory.id}`}
              aria-labelledby={`guide-tab-${activeCategory.id}`}
              className={styles.wasteGuideCard}
            >
              <h4 className={styles.wasteGuideTitle}>{activeCategory.label}</h4>

              <div className={styles.wasteGuideBlock}>
                <p className={styles.wasteFieldLabel}>Contoh di Rumah</p>
                <ul className={styles.wasteExamplesList}>
                  {activeCategory.examples.map((example) => (
                    <li key={example}>{example}</li>
                  ))}
                </ul>
              </div>

              <div className={styles.wasteGuideBlock}>
                <p className={styles.wasteFieldLabel}>Langkah Penanganan</p>
                <p className={styles.wasteBodyText}>
                  {activeCategory.homeHandling}
                </p>
              </div>

              <div className={styles.wasteImpactBanner}>
                <p className={styles.wasteFieldLabel}>Manfaat bagi Warga</p>
                <p className={styles.wasteBodyText}>
                  {activeCategory.impactNote}
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Sorting Quiz */}
          <div className={styles.surfacePanel}>
            <div className={styles.quizTopRow}>
              <div>
                <h3 className={styles.panelHeading}>
                  Simulasi Pilah Sampah Warga
                </h3>
                <p className={styles.panelLead}>
                  Tentukan wadah yang paling tepat untuk kasus sampah berikut.
                </p>
              </div>
              <span className={styles.statusNeutral}>
                Soal {scenarioIdx + 1} / {WASTE_SORTING_SCENARIOS.length}
              </span>
            </div>

            {quizCompleted ? (
              <div className={styles.quizResultCard}>
                <h4 className={styles.wasteGuideTitle}>
                  Simulasi Selesai ({totalCorrect} dari{" "}
                  {WASTE_SORTING_SCENARIOS.length} Benar)
                </h4>
                <p className={styles.wasteBodyText}>
                  Anda telah menyelesaikan seluruh skenario latihan pemilahan
                  sampah rumah tangga. Ulangi kapan saja saat mendampingi sesi
                  edukasi warga.
                </p>
                <div className={styles.formActions}>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={handleResetSimulation}
                  >
                    Ulangi Simulasi
                  </button>
                </div>
              </div>
            ) : (
              <div className={styles.quizCard}>
                <div className={styles.quizQuestionBox}>
                  <p className={styles.wasteFieldLabel}>Barang yang Ditemui</p>
                  <h4 className={styles.quizItemName}>
                    {currentScenario.itemName}
                  </h4>
                  <p className={styles.quizHint}>
                    Petunjuk: {currentScenario.contextHint}
                  </p>
                </div>

                <div
                  className={styles.quizOptionsGrid}
                  role="group"
                  aria-label="Pilihan kategori sampah"
                >
                  {WASTE_CATEGORIES.map((category) => {
                    const isPicked = pickedAnswer === category.id;
                    const isRightAnswer =
                      pickedAnswer && currentScenario.answer === category.id;
                    const isWrongPick =
                      isPicked && category.id !== currentScenario.answer;

                    return (
                      <button
                        key={category.id}
                        type="button"
                        disabled={Boolean(pickedAnswer)}
                        onClick={() => handleSelectOption(category.id)}
                        className={`${styles.quizOptionBtn} ${
                          isRightAnswer ? styles.quizOptionCorrect : ""
                        } ${isWrongPick ? styles.quizOptionWrong : ""}`}
                      >
                        <span className={styles.quizOptionCode}>
                          {OPTION_LETTERS[category.id]}
                        </span>
                        <span className={styles.quizOptionText}>
                          {category.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {pickedAnswer && (
                  <div
                    role="status"
                    className={
                      isCorrect
                        ? styles.quizFeedbackSuccess
                        : styles.quizFeedbackError
                    }
                  >
                    <p className={styles.quizFeedbackTitle}>
                      {isCorrect
                        ? "Tepat Sekali!"
                        : `Belum Tepat - Kategori Tepat: ${answerCategoryInfo?.shortLabel ?? currentScenario.answer}`}
                    </p>
                    <p className={styles.quizFeedbackBody}>
                      {currentScenario.explanation}
                    </p>
                    <div className={styles.formActions}>
                      <button
                        type="button"
                        className={styles.primaryBtn}
                        onClick={handleNextScenario}
                      >
                        {scenarioIdx + 1 < WASTE_SORTING_SCENARIOS.length
                          ? "Soal Berikutnya"
                          : "Lihat Ringkasan Skor"}
                      </button>
                      {totalAnswered > 0 && (
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={handleResetSimulation}
                        >
                          Ulang dari Awal
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
