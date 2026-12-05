
export function Home() {
  return (
    <main className="home">
      <img className="home-logo" src="/snug-logo.png" alt="Snug logo" width={160} height={160} />
      <h1>Sleep apnea treatment you don’t feel.</h1>
      <p className="lead">
        Most people who quit CPAP do it in the first weeks, usually because the mask leaks or dries their mouth, and the
        machine can’t see it. Snug fits the mask on night one, hears how each night felt, and turns every problem into a fix.
      </p>
      <p className="muted small">
        Hackathon prototype · fictional patients · not a medical device ·{" "}
        <a href="https://github.com/SissiLai361/Snug_demo">Source on GitHub</a>
      </p>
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
        <a className="home-card" href="/site/technical-design.html">
          <strong>Technical design</strong>
          <span>Engineering strategy: custom cushion, Snug Clip, sensor fusion, control loops.</span>
        </a>
      </div>
    </main>
  );
}
