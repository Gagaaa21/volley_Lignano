export function TopBar({ title }: { title: string }) {
  return (
    <header className="lg-topbar">
      <h1>{title}</h1>
      <nav className="lg-seg" aria-label="Squadra">
        <a href="#" aria-current="true">
          U14·U15
        </a>
        <a href="#">Mini</a>
      </nav>
      <span className="lg-avatar" aria-hidden>
        GA
      </span>
    </header>
  );
}
