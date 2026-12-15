import { requireSignedIn } from "@/lib/auth/session";
import AppSidebar from "@/components/AppSidebar";
import styles from "./page.module.css";

export default async function DownloadsPage() {
  await requireSignedIn();

  return (
    <main className={styles.shell}>
      <aside className={styles.sidebar} aria-label="Klaritee Focus navigation">
        <AppSidebar activeItem="extensions" newAnalysisHref="/app" />
      </aside>

      <section className={styles.main}>
        <div className={styles.content}>
          <header className={styles.header}>
            <h1>Extensions</h1>
            <p className={styles.lead}>
              Klaritee can run in Chrome while you read agreements on the web and in Microsoft Word while you review documents.
            </p>
          </header>

          <section className={styles.product}>
            <h2>Chrome Extension</h2>
            <p className={styles.copy}>
              Highlights recognized legal terms directly on the webpage and opens Klaritee beside the content.
            </p>
            <a className={styles.primaryButton} href="/downloads/klaritee-extension.zip" download="klaritee-extension.zip">
              Download Chrome Extension
            </a>
            <div className={styles.instructions}>
              <h3>Install in Chrome</h3>
              <ol>
                <li>Download the ZIP file.</li>
                <li>Extract the ZIP to a folder on your computer.</li>
                <li>Open <code>chrome://extensions</code> in Chrome.</li>
                <li>Turn on <strong>Developer mode</strong>.</li>
                <li>Click <strong>Load unpacked</strong>.</li>
                <li>Select the extracted Klaritee folder that contains <code>manifest.json</code>.</li>
                <li>Pin Klaritee from Chrome&apos;s Extensions menu if you want it visible in the toolbar.</li>
              </ol>
            </div>
          </section>

          <section className={styles.product}>
            <h2>Microsoft Word</h2>
            <p className={styles.copy}>
              Reads the open document, highlights recognized language, and lets you move between the source text and the
              corresponding explanation in the task pane.
            </p>
            <a className={styles.primaryButton} href="/word-addin/manifest.xml" download="klaritee-word-addin-manifest.xml">
              Download Word Add-in
            </a>
            <div className={styles.instructions}>
              <h3>Install in Microsoft Word for the web</h3>
              <ol>
                <li>Download the Klaritee Word add-in manifest.</li>
                <li>Open Microsoft Word in your web browser and open the document.</li>
                <li>Go to <strong>Insert → Add-ins</strong>.</li>
                <li>Choose <strong>Upload My Add-in</strong>.</li>
                <li>Select the downloaded Klaritee manifest XML file.</li>
                <li>Upload the manifest. Klaritee will open as an add-in panel in Word for the web.</li>
              </ol>
              <p className={styles.copy}>
                Word loads add-ins over HTTPS only. Download the manifest from this server&apos;s HTTPS address. SETUP.md
                explains how to run Klaritee Focus over HTTPS on your own computer.
              </p>
            </div>
          </section>

        </div>
      </section>
    </main>
  );
}
