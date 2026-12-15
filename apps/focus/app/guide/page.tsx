import { requireSignedIn } from "@/lib/auth/session";
import AppSidebar from "@/components/AppSidebar";
import styles from "./page.module.css";

const STEPS = [
  {
    n: "01",
    title: "Add the contract",
    copy: "Paste the text or upload a supported document, then run the analysis.",
  },
  {
    n: "02",
    title: "Review recognized terms",
    copy: "Focus identifies contract language it recognizes and shows where those terms appear.",
  },
  {
    n: "03",
    title: "Read the plain-English meaning",
    copy: "Open a finding to see what the language means, why it matters, and where to look nearby.",
  },
  {
    n: "04",
    title: "Move through the findings",
    copy: "Continue through the recognized terms without losing the contract context beside them.",
  },
  {
    n: "05",
    title: "Use Spotted for the fast scan",
    copy: "Spotted gives you another way to see the recognized terms and how often they appear.",
  },
  {
    n: "06",
    title: "Take the reports with you",
    copy: "Focus generates the available reports from the same analysis so you can keep, cite, or share the output you need.",
  },
];

export default async function GuidePage() {
  await requireSignedIn();

  return (
    <main className={styles.shell}>
      <aside className={styles.sidebar} aria-label="Klaritee Focus navigation">
        <AppSidebar activeItem="guide" newAnalysisHref="/app" />
      </aside>

      <section className={styles.main}>
        <div className={styles.content}>
          <header className={styles.header}>
            <p className={styles.eyebrow}>USER GUIDE</p>
            <h1>How Focus works.</h1>
            <p className={styles.lead}>
              Submit the agreement, inspect what was recognized, read the explanation,
              review the source language, and take the generated reports with you. The
              analysis is deterministic: the same contract always gives the same result.
            </p>
          </header>

          <section className={styles.steps} aria-label="Klaritee Focus guide">
            {STEPS.map((step) => (
              <article className={styles.step} key={step.n}>
                <span className={styles.stepNumber}>{step.n}</span>
                <div>
                  <h2>{step.title}</h2>
                  <p>{step.copy}</p>
                </div>
              </article>
            ))}
          </section>

          <section className={styles.reports}>
            <p className={styles.eyebrow}>REPORTS</p>
            <h2>One analysis. Multiple useful views.</h2>
            <p>
              Depending on the current Focus release, the reports area can include the
              Executive Summary, Category Coverage, Report of Findings, Flagged Clauses,
              Audit, Certificate of Analysis, Annotated Redline, and Compliance &amp;
              Governance Report.
            </p>
          </section>
        </div>
      </section>
    </main>
  );
}
