import { requireSignedIn } from "@/lib/auth/session";
import AppSidebar from "@/components/AppSidebar";
import styles from "./page.module.css";

export default async function FoundingFirmPage() {
  await requireSignedIn();

  return (
    <main className={styles.shell}>
      <aside className={styles.sidebar} aria-label="Klaritee Focus navigation">
        <AppSidebar activeItem="founding-firm" newAnalysisHref="/app" />
      </aside>

      <section className={styles.main}>
        <div className={styles.card}>
          <header className={styles.header}>
            <h1>Build the future of contracting with us.</h1>

            <div className={styles.intro}>
              <p className={styles.lead}>
                We’re selecting <strong>one law firm</strong> to work directly with Klaritee
                at this stage of Focus. You’ll have lifetime access to Klaritee tools,
                direct access to what we’re building, and a meaningful voice in what gets
                engineered next.
              </p>

              <p>
                We want a firm that will use Focus on real contracts, push it, question it,
                tell us where it saves time, tell us where it falls short, and help us make
                it more useful for the people who actually work with agreements every day.
                In return, we’ll work directly with your firm as the system evolves,
                incorporating practical feedback into the product and expanding what you
                have access to as Klaritee grows.
              </p>

              <p>
                Contracts sit underneath businesses, employment, partnerships,
                transactions, property, technology, families, and enormous amounts of
                everyday decision-making. Better tools around contracts can give more
                people a clearer understanding of what they are agreeing to, give legal
                professionals better ways to examine language at scale, and give firms more
                time for the work that actually requires their judgment.
              </p>

              <p className={styles.onePercent}>
                <strong>Focus represents roughly 1% of Klaritee’s overall capability.</strong>{" "}
                It is the portion we’re putting into the market first so people can use the
                architecture, inspect the results, and see what the system can already do.
                The founding firm will have a front-row seat as the rest develops.
              </p>
            </div>
          </header>

          <section className={styles.benefits} aria-labelledby="founding-firm-means">
            <div>
              <h2 id="founding-firm-means">What being the Founding Firm means</h2>
              <p className={styles.benefitLead}>
                Use the system. Tell us what you see. Help shape where it goes.
              </p>
            </div>
            <ul>
              <li>Lifetime access to Klaritee tools</li>
              <li>Direct communication with the people building them</li>
              <li>A meaningful voice in what gets engineered next</li>
              <li>Early access to additional Klaritee capabilities as they become available</li>
              <li>One request from us: use it and give us candid feedback</li>
            </ul>
          </section>
        </div>
      </section>
    </main>
  );
}
