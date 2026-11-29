import { TabBar } from './TabBar';

/** Mobile app frame: brand header, the active tab's content, and the tab bar. */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <header className="shell__header">
        <span className="wordmark" aria-label="Coy">
          coy<span className="wordmark__dot" aria-hidden="true" />
        </span>
      </header>
      <main className="shell__main">{children}</main>
      <TabBar />
    </div>
  );
}
