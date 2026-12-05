import { HomeLink } from "./ui";

export function DemoView() {
  return (
    <div className="demo">
      <header className="demo-bar">
        <HomeLink size={26} />
        <span className="demo-hint">Check in as Mike on the left; watch the Care Console update on the right.</span>
        <a className="back-link light" href="/">
          ← Start page
        </a>
      </header>
      <div className="demo-phone">
        <iframe title="Snug patient app" src="/patient?p=mike" allow="camera" />
      </div>
      <div className="demo-console">
        <iframe title="Snug Care console" src="/care" />
      </div>
    </div>
  );
}
