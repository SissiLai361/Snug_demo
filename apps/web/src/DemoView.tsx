export function DemoView() {
  return (
    <div className="demo">
      <div className="demo-phone">
        <iframe title="Snug patient app" src="/patient?p=mike" allow="camera" />
      </div>
      <div className="demo-console">
        <iframe title="Snug Care console" src="/care" />
      </div>
    </div>
  );
}
