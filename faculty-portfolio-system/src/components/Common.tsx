import type { FormEvent, ReactNode } from 'react'
import { departments, ranks } from '../constants'
import type { Faculty, PortfolioReviewStatus, Status } from '../types'
import { Icon } from './Icon'

export function StatCard({ label, value, detail, icon, tone, progress }: { label: string; value: string | number; detail: string; icon: string; tone: string; progress?: number }) {
  return <div className="stat-card">
    <div className={`stat-icon ${tone}`}><Icon name={icon} size={19} /></div>
    <div className="stat-label">{label}</div>
    <div className="stat-value">{value}</div>
    <div className="stat-detail">{progress !== undefined && <div className="mini-progress"><i style={{ width: `${progress}%` }} /></div>}{detail}</div>
  </div>
}

export function PersonCell({ person }: { person: Faculty }) {
  return <div className="person-cell"><div className="avatar small">{person.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</div><div><b>{person.name}</b><span>{person.email}</span></div></div>
}

export function CompletionCell({ value }: { value: number }) {
  return <div className="completion-cell"><div className="table-progress"><i style={{ width: `${value}%` }} /></div><span>{value}%</span></div>
}

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`status-badge ${status.toLowerCase()}`}><i />{status}</span>
}

export function PortfolioReviewBadge({ status }: { status?: PortfolioReviewStatus }) {
  const value = status ?? 'pending'
  const label = value === 'approved' ? 'Approved' : value === 'revision_requested' ? 'Revision requested' : 'Awaiting review'
  return <span className={`status-badge review-${value}`}><i />{label}</span>
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return <div className="empty-state"><div className="empty-icon"><Icon name="folder" size={20} /></div><b>{title}</b><span>{text}</span></div>
}

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="modal" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-header"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" /></button></div>
      {children}
    </section>
  </div>
}

export function FacultyForm({ person, onSubmit, onCancel, profileOnly = false }: { person: Faculty | null; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onCancel: () => void; profileOnly?: boolean }) {
  return <form className="faculty-form" onSubmit={onSubmit}>
    <label>Full name<input name="name" defaultValue={person?.name} placeholder="e.g. Maria Lourdes Reyes" minLength={3} required /></label>
    <label>Email address<input name="email" type="email" defaultValue={person?.email} placeholder="name@sorsu.edu.ph" required /></label>
    <div className="form-grid">
      <label>Academic rank<select name="rank" defaultValue={person?.rank ?? ''} required><option value="" disabled>Select rank</option>{ranks.map((rank) => <option key={rank}>{rank}</option>)}</select></label>
      <label>Department<select name="department" defaultValue={person?.department ?? ''} required><option value="" disabled>Select department</option>{departments.map((department) => <option key={department}>{department}</option>)}</select></label>
    </div>
    {!person && !profileOnly && <p className="form-hint">A temporary password will be assigned: <b>faculty123</b></p>}
    <div className="modal-actions"><button type="button" className="btn btn-outline" onClick={onCancel}>Cancel</button><button type="submit" className="btn btn-primary">{profileOnly ? 'Save changes' : person ? 'Save changes' : 'Add faculty member'}</button></div>
  </form>
}
