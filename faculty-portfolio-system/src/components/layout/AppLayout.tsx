import type { ReactNode } from 'react'
import type { Faculty, UserSession } from '../../types'
import { Icon } from '../Icon'

type AppLayoutProps = {
  session: UserSession
  currentFaculty?: Faculty
  isAdmin: boolean
  page: string
  pendingFacultyCount: number
  pendingReviewCount: number
  mobileNav: boolean
  onMobileNav: (open: boolean) => void
  onNavigate: (page: string) => void
  onLogout: () => void
  onNotify: (message: string) => void
  children: ReactNode
}

export function AppLayout({ session, currentFaculty, isAdmin, page, pendingFacultyCount, pendingReviewCount, mobileNav, onMobileNav, onNavigate, onLogout, onNotify, children }: AppLayoutProps) {
  const navigation = isAdmin
    ? [['Dashboard', 'grid'], ['Account Approvals', 'users'], ['Manage Faculty', 'users'], ['Faculty Portfolios', 'folder'], ['Analytics Dashboard', 'chart'], ['Reports', 'report']]
    : [['Dashboard', 'grid'], ['My Profile', 'users'], ['My Portfolio', 'folder'], ['Analytics', 'chart'], ['Reports', 'report']]
  const title = page === 'Analytics Dashboard' ? 'Analytics' : page

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="brand"><img className="brand-mark-logo" src="/graduate-analytics-logo.png" alt="Graduate analytics dashboard logo" /><div><strong>SorSU</strong><span>FACULTY PORTAL</span></div><button className="icon-btn sidebar-close" onClick={() => onMobileNav(false)} aria-label="Close menu"><Icon name="close" /></button></div>
      <div className="campus-label">BULAN CAMPUS</div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{navigation.map(([label, icon]) => <button key={label} className={`nav-item ${page === label ? 'active' : ''}`} onClick={() => onNavigate(label)}><Icon name={icon} /><span>{label}</span>{label === 'Faculty Portfolios' && pendingReviewCount > 0 && <span className="nav-count">{pendingReviewCount}</span>}{label === 'Account Approvals' && pendingFacultyCount > 0 && <span className="nav-count">{pendingFacultyCount}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-box"><span className="help-icon">?</span><div><b>Need help?</b><span>Contact your campus administrator.</span></div></div><button className="nav-item logout-btn" onClick={onLogout}><Icon name="logout" /><span>Log out</span></button></div>
      <div className="sidebar-foot">SORSU • BULAN CAMPUS <span>v1.0</span></div>
    </aside>
    {mobileNav && <button className="nav-scrim" onClick={() => onMobileNav(false)} aria-label="Close navigation" />}
    <main className="main-area">
      <header className="topbar">
        <button className="icon-btn mobile-menu" onClick={() => onMobileNav(true)} aria-label="Open menu"><Icon name="menu" /></button>
        <div className="breadcrumb">Workspace <span>/</span> <b>{title}</b></div>
        <div className="topbar-right"><span className="academic-year"><Icon name="calendar" size={15} /> AY 2025–2026</span><button className="icon-btn notification-btn" aria-label="Notifications" onClick={() => onNotify('You’re all caught up.')}><Icon name="bell" /><i /></button><div className="top-user"><div className="avatar">{session.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</div><div><b>{session.name}</b><span>{isAdmin ? 'Administrator' : currentFaculty?.rank ?? 'Faculty Member'}</span></div></div></div>
      </header>
      <div className="page-content">{children}</div>
    </main>
  </div>
}
