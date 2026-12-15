import { requireSignedIn } from "@/lib/auth/session";
import AppSidebar from "@/components/AppSidebar";
import styles from "./page.module.css";

const FAQS = [
  {
    q: "What is Klaritee Focus?",
    a: "Klaritee Focus reviews contract language through deterministic rules and returns structured findings, explanations, source-linked detail, and downloadable reports.",
  },
  {
    q: "How does the analysis work?",
    a: "Focus runs the submitted contract through a deterministic rules engine. The same engine version, settings, and input are designed to produce the same result.",
  },
  {
    q: "Is this legal advice?",
    a: "No. Focus is an analysis tool. It helps you inspect contract language and understand what was identified, but it does not tell you whether to sign an agreement or replace advice from a qualified attorney.",
  },
  {
    q: "What files can I upload?",
    a: "Focus accepts text-based PDF, DOCX, TXT, and Markdown files. Scanned image-only PDFs may not contain extractable text.",
  },
  {
    q: "Does Focus keep my contract?",
    a: "No. Focus analyzes the contract in the request that submits it and returns the result. Contract text and results are not written to the database or to disk. The only records Focus stores are API keys.",
  },
  {
    q: "What happens after I run a contract?",
    a: "Start with the main findings, inspect the exact contract language behind any flagged item, then open Reports when you want a portable version of the analysis.",
  },
  {
    q: "Why are there multiple reports?",
    a: "Each report presents the same analysis for a different purpose: a fast overview, detailed findings, category coverage, audit information, or a document-centered review. Use the one that fits what you need to do next.",
  },
  {
    q: "Can Focus miss something?",
    a: "Yes. No analysis system should be treated as infallible. Focus is designed to make review faster, more consistent, and easier to inspect, while keeping the original contract available for your own review.",
  },
];

export default async function FAQPage() {
  await requireSignedIn();

  return (
    <main className={styles.shell}>
      <aside className={styles.sidebar} aria-label="Klaritee Focus navigation">
        <AppSidebar activeItem="faq" newAnalysisHref="/app" />
      </aside>

      <section className={styles.main}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>HELP</p>
          <h1>FAQ</h1>
          <p>
            The short answers to the questions most people should have before using Focus.
          </p>
        </header>

        <div className={styles.faqList}>
          {FAQS.map((item) => (
            <details className={styles.faqItem} key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
