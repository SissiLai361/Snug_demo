import { Logo } from "./ui";

export function Home() {
  return (
    <main className="home">
      <Logo size={64} />
      <h1>Sleep apnea treatment you don’t feel.</h1>
      <p className="muted">Hackathon demo · fictional patients · not a medical device</p>
      <div className="home-links">
        <a className="home-card" href="/patient">
          <strong>Patient app</strong>
          <span>Snug Fit face scan and Snug Coach morning check-in. Open on a phone.</span>
        </a>
        <a className="home-card" href="/care">
          <strong>Snug Care</strong>
          <span>Supplier console: patients ranked by dropout risk, live.</span>
        </a>
        <a className="home-card" href="/demo">
          <strong>Side-by-side demo</strong>
          <span>Both on one screen, for presenting from a single laptop.</span>
        </a>
      </div>
    </main>
  );
}
