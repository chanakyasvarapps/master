import type { ReactNode } from 'react';
import { Boxes, Database, GitBranch, LayoutDashboard, Settings2 } from 'lucide-react';

interface AppShellProps {
  children: ReactNode;
  savedCount: number;
  status: string;
  onShowSaved: () => void;
}

export function AppShell({ children, savedCount, status, onShowSaved }: AppShellProps) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#workspace" aria-label="Master workspace">
          <span className="brand-mark">N</span>
          <span><strong>Master</strong><small>Data platform</small></span>
        </a>
        <div className="nav-group">
          <span className="nav-heading">Workspace</span>
          <a className="nav-link" href="#workspace"><LayoutDashboard size={16} /> Overview</a>
          <a className="nav-link active" href="#designer"><Database size={16} /> Table designer</a>
          <a className="nav-link" href="#catalogue"><Boxes size={16} /> Data catalogue</a>
          <a className="nav-link" href="#relationships"><GitBranch size={16} /> Relationships</a>
        </div>
        <div className="nav-group">
          <span className="nav-heading">Manage</span>
          <button className="nav-link nav-button" onClick={onShowSaved}>
            <Database size={16} /> Saved designs <span className="nav-count">{savedCount}</span>
          </button>
          <a className="nav-link muted-link" href="#settings"><Settings2 size={16} /> Settings</a>
        </div>
        <div className="sidebar-footer">
          <span className="workspace-label">ACTIVE WORKSPACE</span>
          <strong>Data modeling</strong>
          <span className="environment"><i /> Development environment</span>
        </div>
      </aside>
      <main className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><b>/</b><strong>Table designer</strong></div>
          <div className="topbar-tools"><span className="connection-state"><i /> {status}</span><span className="user-avatar">NS</span></div>
        </header>
        {children}
      </main>
    </div>
  );
}
