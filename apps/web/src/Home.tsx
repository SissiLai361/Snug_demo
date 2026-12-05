import { Logo } from "./ui";

export function Home() {
  return (
    <main className="home">
      <Logo size={64} />
      <h1>Sleep apnea treatment you don’t feel.</h1>
      <p className="lead">
        Most people who quit CPAP do it in the first weeks, usually because the mask leaks or dries their mouth, and the
        machine can’t see it. Snug fits the mask on night one, hears how each night felt, and turns every problem into a fix.
      </p>
      <p className="muted small">Hackathon prototype · fictional patients · not a medical device</p>
      <div className="home-links">
        <a className="home-card" href="/demo">
          <strong>Live demo</strong>
          <span>Patient app and Care Console side by side. Start here.</span>
        </a>
        <a className="home-card" href="/patient">
          <strong>Patient app</strong>
          <span>Snug Fit face scan and Night Coach check-in. Best on a phone.</span>
        </a>
        <a className="home-card" href="/care">
          <strong>Care Console</strong>
          <span>Equipment-supplier workspace: patients ranked by dropout risk, live.</span>
        </a>
        <a className="home-card" href="/site/index.html">
          <strong>Product website</strong>
          <span>The full Snug vision: packages, product portfolio and roadmap.</span>
        </a>
      </div>
    </main>
  );
}
