import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import './App.css'
import './theme.css'
import { AppLayout as SharedAppLayout } from './components/layout/AppLayout'
import { LoginScreen as SharedLoginScreen, PendingApprovalScreen as SharedPendingApprovalScreen } from './components/auth/AuthScreens'
import {
  firebaseConfigured,
  removePortfolioFile,
  saveFaculty as saveFacultyRecord,
  signIn,
  registerFaculty,
  signOutUser,
  subscribeToAuth,
  getUserProfile,
  saveUserProfile,
  subscribePendingFaculty,
  approveFacultyAccount,
  subscribeFaculty,
  subscribePortfolios,
  reviewPortfolioFile,
  uploadPortfolioFile,
  deleteFaculty as deleteFacultyRecord,
  type FacultyRecord,
  type PortfolioRecord,
  type UserProfile,
} from './firebase'

type Role = 'admin' | 'faculty'
type Status = 'Submitted' | 'Pending' | 'Incomplete'
type PortfolioReviewStatus = NonNullable<PortfolioFile['reviewStatus']>
type Faculty = FacultyRecord
type PortfolioFile = PortfolioRecord
type UserSession = { role: Role; facultyId?: string; name: string; email?: string; rank?: string; department?: string }

const categories = [
  'Personal Data Sheet', 'Syllabi', 'Class Records', 'Grading Sheets',
  'Accomplishment Reports', 'Exams (Midterm and Final)', 'Quizzes and Tests',
  'Table of Specifications', 'Rubrics', 'Sample Student Projects',
  'Instructional Materials', 'PRC License', 'Trainings and Seminars',
  'Research Projects', 'Extension Projects', 'Documentation',
  'Membership in Organization',
]
const portfolioFileTypes: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
}
const maxPortfolioFileSize = 2 * 1024 * 1024 * 1024
const ranks = ['Instructor I', 'Instructor II', 'Instructor III', 'Assistant Professor I', 'Assistant Professor II', 'Associate Professor I', 'Professor I']
const departments = ['Arts and Sciences', 'Education', 'Engineering and Technology', 'Business and Management']
function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    folder: <><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M3 11h18" /></>,
    chart: <><path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-5 5" /></>,
    report: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5M12 15V3" /></>,
    upload: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5M12 3v12" /></>,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] ?? paths.folder}</svg>
}

function App() {
  const [faculty, setFaculty] = useState<Faculty[]>([])
  const [files, setFiles] = useState<PortfolioFile[]>([])
  const [pendingFaculty, setPendingFaculty] = useState<UserProfile[]>([])
  const [pendingApproval, setPendingApproval] = useState<{ uid: string; email: string } | null>(null)
  const [session, setSession] = useState<UserSession | null>(null)
  const [page, setPage] = useState('Dashboard')
  const [search, setSearch] = useState('')
  const [selectedFaculty, setSelectedFaculty] = useState('')
  const [modal, setModal] = useState<'faculty' | 'profile' | null>(null)
  const [editingFaculty, setEditingFaculty] = useState<Faculty | null>(null)
  const [toast, setToast] = useState(() => firebaseConfigured ? '' : 'Firebase is not configured. Add the VITE_FIREBASE_* values in .env.local.')
  const [mobileNav, setMobileNav] = useState(false)
  const [uploadingCategories, setUploadingCategories] = useState<Set<string>>(() => new Set())
  const notify = useCallback((message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 3000)
  }, [])

  useEffect(() => subscribeToAuth(async (authUser) => {
    if (!authUser) {
      setSession(null)
      setPendingApproval(null)
      setPendingFaculty([])
      setFaculty([])
      setFiles([])
      return
    }
    try {
      const profile = await getUserProfile(authUser.uid)
      if (profile && profile.uid === authUser.uid && profile.role === 'admin') {
        setPendingApproval(null)
        setFaculty([])
        setFiles([])
        setSession({ role: 'admin', name: profile.name })
      } else if (profile && profile.uid === authUser.uid && profile.role === 'faculty' && profile.status === 'approved') {
        setPendingApproval(null)
        setFaculty([])
        setFiles([])
        setSession({
          role: 'faculty',
          facultyId: profile.facultyId ?? profile.uid,
          name: profile.name,
          email: profile.email,
          rank: profile.rank,
          department: profile.department,
        })
      } else if (profile && profile.uid === authUser.uid && profile.role === 'faculty' && profile.status === 'pending') {
        setSession(null)
        setPendingApproval({ uid: authUser.uid, email: profile.email })
      } else {
        await signOutUser()
        setSession(null)
        setPendingApproval(null)
        notify('This account has no user profile. Ask an administrator to assign its role in Firestore.')
      }
      setPage('Dashboard')
    } catch (error) {
      console.error('Unable to load the signed-in user profile.', error)
      notify(`Could not load your account profile: ${error instanceof Error ? error.message : 'check Firestore connection and rules'}`)
    }
  }), [notify])

  useEffect(() => {
    if (!session) return
    const reportError = (error: Error) => {
      console.error('Unable to read portfolio data from Firestore.', error)
      notify(`Could not load portfolio data: ${error.message}`)
    }
    const facultyId = session.role === 'faculty' ? session.facultyId : undefined
    const stopFaculty = subscribeFaculty(setFaculty, reportError, facultyId)
    const stopPortfolios = subscribePortfolios(setFiles, reportError, facultyId)
    const stopPending = session.role === 'admin'
      ? subscribePendingFaculty(setPendingFaculty, reportError)
      : () => {}
    return () => {
      stopFaculty()
      stopPortfolios()
      stopPending()
    }
  }, [session, notify])

  const persistFaculty = (next: Faculty[]) => {
    const existingIds = new Set(faculty.map((item) => item.id))
    const changed = next.filter((item) => {
      const previous = faculty.find((person) => person.id === item.id)
      return !existingIds.has(item.id) || JSON.stringify(previous) !== JSON.stringify(item)
    })
    setFaculty(next)
    Promise.all(changed.map(saveFacultyRecord)).catch((error) => {
      console.error('Unable to save faculty data.', error)
      notify('Could not save faculty data to Firestore.')
    })
  }
  const persistFiles = (next: PortfolioFile[] | ((current: PortfolioFile[]) => PortfolioFile[])) => {
    setFiles(next)
  }
  const isAdmin = session?.role === 'admin'
  const currentFaculty = useMemo(() => faculty.find((item) => item.id === session?.facultyId)
    ?? (session?.role === 'faculty'
      ? {
          id: session.facultyId ?? '',
          name: session.name,
          email: session.email ?? '',
          rank: session.rank ?? 'Faculty Member',
          department: session.department ?? 'Department not set',
        }
      : undefined), [faculty, session])
  const ownedFaculty = useMemo(() => isAdmin ? faculty : currentFaculty ? [currentFaculty] : [], [currentFaculty, faculty, isAdmin])
  const visibleFiles = files.filter((file) => ownedFaculty.some((item) => item.id === file.facultyId))
  const completion = (facultyId: string) => Math.round((files.filter((file) => file.facultyId === facultyId).length / categories.length) * 100)
  const statusOf = (facultyId: string): Status => {
    const count = files.filter((file) => file.facultyId === facultyId).length
    return count === 0 ? 'Pending' : count >= categories.length ? 'Submitted' : 'Incomplete'
  }
  const pageFaculty = useMemo(() => ownedFaculty.filter((item) => `${item.name} ${item.email} ${item.department} ${item.rank}`.toLowerCase().includes(search.toLowerCase())), [ownedFaculty, search])

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email')).trim().toLowerCase()
    const password = String(form.get('password'))
    try {
      await signIn(email, password)
    } catch (error) {
      console.error('Firebase sign-in failed.', error)
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : ''
      notify(code === 'auth/operation-not-allowed'
        ? 'Email/Password sign-in is disabled in Firebase Authentication.'
        : code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password'
          ? 'No matching Firebase account was found. Check the email and password.'
          : `Sign-in failed: ${error instanceof Error ? error.message : 'check Firebase Authentication settings.'}`)
    }
  }
  const logout = async () => {
    await signOutUser()
    setSession(null)
    setPendingApproval(null)
    setPage('Dashboard')
  }
  const checkApproval = async () => {
    if (!pendingApproval) return
    try {
      const profile = await getUserProfile(pendingApproval.uid)
      if (profile?.role === 'faculty' && profile.status === 'approved') {
        setPendingApproval(null)
        setSession({ role: 'faculty', facultyId: profile.facultyId, name: profile.name })
        setPage('Dashboard')
      } else {
        notify('Your account is still waiting for administrator approval.')
      }
    } catch (error) {
      console.error('Unable to check faculty approval status.', error)
      notify(`Could not check approval status: ${error instanceof Error ? error.message : 'try again later'}`)
    }
  }
  const approveAccount = async (profile: UserProfile) => {
    try {
      await approveFacultyAccount(profile.uid)
      notify(`${profile.name}'s account was approved.`)
    } catch (error) {
      console.error('Unable to approve faculty account.', error)
      notify(`Could not approve this account: ${error instanceof Error ? error.message : 'try again later'}`)
    }
  }
  const addRegistration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email')).trim().toLowerCase()
    if (faculty.some((item) => item.email.toLowerCase() === email)) { notify('An account with this email already exists.'); return }
    try {
      await registerFaculty({
        name: String(data.get('name')).trim(),
        email,
        rank: String(data.get('rank')),
        department: String(data.get('department')),
      }, String(data.get('password')))
      notify('Registration submitted. Your account is pending administrator approval.')
    } catch (error) {
      console.error('Firebase registration failed.', error)
      notify('Could not create the account. The email may already be in use.')
    }
  }
  const saveFaculty = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email')).trim().toLowerCase()
    if (faculty.some((item) => item.email.toLowerCase() === email && item.id !== editingFaculty?.id)) { notify('That email is already in use.'); return }
    if (editingFaculty) {
      persistFaculty(faculty.map((item) => item.id === editingFaculty.id ? { ...item, name: String(data.get('name')).trim(), email, rank: String(data.get('rank')), department: String(data.get('department')) } : item))
      notify('Faculty record updated.')
    } else {
      persistFaculty([...faculty, { id: crypto.randomUUID(), name: String(data.get('name')).trim(), email, rank: String(data.get('rank')), department: String(data.get('department')) }])
      notify('Faculty record added.')
    }
    setModal(null)
    setEditingFaculty(null)
  }
  const deleteFaculty = (person: Faculty) => {
    if (!window.confirm(`Delete ${person.name} and all their portfolio documents? This cannot be undone.`)) return
    deleteFacultyRecord(person.id).then(() => {
      notify('Faculty record deleted.')
    }).catch((error) => {
      console.error('Unable to delete faculty record.', error)
      notify('Could not delete the faculty record.')
    })
  }
  const uploadFile = async (facultyId: string, category: string, input: HTMLInputElement) => {
    const file = input.files?.[0]
    if (!file) return
    const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
    const contentType = portfolioFileTypes[extension]
    if (!contentType) { notify('Use a PDF, Word, Excel, JPG, or PNG file.'); input.value = ''; return }
    if (file.size > maxPortfolioFileSize) { notify('Files must be 2 GB or smaller.'); input.value = ''; return }
    const uploadKey = `${facultyId}:${category}`
    if (uploadingCategories.has(uploadKey)) return
    setUploadingCategories((current) => new Set(current).add(uploadKey))
    const updatedAt = new Date().toISOString()
    try {
      const next = await uploadPortfolioFile(facultyId, category, file, updatedAt, contentType)
      persistFiles((current) => [...current.filter((item) => item.facultyId !== facultyId || item.category !== category), next])
      const allCategoriesSubmitted = categories.every((item) => item === category || files.some((portfolioFile) => portfolioFile.facultyId === facultyId && portfolioFile.category === item))
      notify(allCategoriesSubmitted
        ? `${category} submitted successfully. All portfolio categories are now submitted.`
        : `${category} submitted successfully.`)
    } catch (error) {
      console.error('Unable to upload portfolio file.', error)
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : ''
      notify(code
        ? `Upload failed (${code}). Check Firebase Storage setup, deployed rules, and account approval.`
        : `Upload failed: ${error instanceof Error ? error.message : 'check Firebase Storage setup and try again.'}`)
    } finally {
      setUploadingCategories((current) => {
        const next = new Set(current)
        next.delete(uploadKey)
        return next
      })
      input.value = ''
    }
  }
  const reviewFile = async (file: PortfolioFile, reviewStatus: PortfolioReviewStatus, reviewNote: string) => {
    if (session?.role !== 'admin') return false
    if (reviewStatus === 'revision_requested' && !reviewNote.trim()) {
      notify('Add a note explaining what the faculty member needs to revise.')
      return false
    }
    try {
      const reviewedAt = await reviewPortfolioFile(file, reviewStatus, reviewNote)
      persistFiles((current) => current.map((item) => item.facultyId === file.facultyId && item.category === file.category
        ? { ...item, reviewStatus, reviewNote: reviewStatus === 'revision_requested' ? reviewNote.trim() : '', reviewedAt }
        : item))
      notify(reviewStatus === 'approved' ? `${file.category} approved.` : `Revision requested for ${file.category}.`)
      return true
    } catch (error) {
      console.error('Unable to review portfolio file.', error)
      notify(`Could not save this review: ${error instanceof Error ? error.message : 'check Firestore rules and try again.'}`)
      return false
    }
  }
  const removeFile = (file: PortfolioFile) => {
    if (!window.confirm(`Remove ${file.category} document "${file.fileName}"?`)) return
    removePortfolioFile(file).then(() => {
      persistFiles((current) => current.filter((item) => item.facultyId !== file.facultyId || item.category !== file.category))
      notify('Portfolio document removed.')
    }).catch((error) => {
      console.error('Unable to remove portfolio file.', error)
      notify('Could not remove the document.')
    })
  }

  if (pendingApproval) return <SharedPendingApprovalScreen email={pendingApproval.email} onCheck={checkApproval} onLogout={logout} toast={toast} />
  if (!session) return <SharedLoginScreen onLogin={login} onRegister={addRegistration} notify={notify} toast={toast} />

  const navTo = (item: string) => { setPage(item); setSearch(''); setMobileNav(false) }

  return <SharedAppLayout
    session={session}
    currentFaculty={currentFaculty}
    isAdmin={isAdmin}
    page={page}
    pendingFacultyCount={pendingFaculty.length}
    pendingReviewCount={files.filter((file) => !file.reviewStatus || file.reviewStatus === 'pending').length}
    mobileNav={mobileNav}
    onMobileNav={setMobileNav}
    onNavigate={navTo}
    onLogout={logout}
    onNotify={notify}
  >
        {page === 'Dashboard' && <Dashboard isAdmin={isAdmin} faculty={ownedFaculty} files={visibleFiles} completion={completion} statusOf={statusOf} onNavigate={navTo} onSelectFaculty={setSelectedFaculty} />}
        {isAdmin && page === 'Account Approvals' && <ApprovalsPage profiles={pendingFaculty} onApprove={approveAccount} />}
        {page === 'Manage Faculty' && <FacultyPage faculty={pageFaculty} search={search} setSearch={setSearch} onAdd={() => { setEditingFaculty(null); setModal('faculty') }} onEdit={(person) => { setEditingFaculty(person); setModal('faculty') }} onDelete={deleteFaculty} onView={(id) => { setSelectedFaculty(id); setPage('Faculty Portfolios') }} completion={completion} statusOf={statusOf} />}
        {((isAdmin && page === 'Faculty Portfolios') || (!isAdmin && page === 'My Portfolio')) && <PortfolioPage faculty={ownedFaculty} files={visibleFiles} isAdmin={isAdmin} selectedFaculty={selectedFaculty} uploadingCategories={uploadingCategories} onSelectFaculty={setSelectedFaculty} onUpload={uploadFile} onRemove={removeFile} onReview={reviewFile} onOpenFaculty={(id) => { setSelectedFaculty(id); setPage('Faculty Portfolios') }} />}
        {(page === 'Analytics Dashboard' || page === 'Analytics') && <AnalyticsPage faculty={ownedFaculty} files={visibleFiles} completion={completion} statusOf={statusOf} isAdmin={isAdmin} />}
        {page === 'Reports' && <ReportsPage faculty={ownedFaculty} files={visibleFiles} statusOf={statusOf} />}
        {page === 'My Profile' && currentFaculty && <ProfilePage person={currentFaculty} onEdit={() => { setEditingFaculty(currentFaculty); setModal('profile') }} />}
    {modal && <Modal title={modal === 'profile' ? 'Edit my profile' : editingFaculty ? 'Edit faculty member' : 'Add faculty member'} onClose={() => { setModal(null); setEditingFaculty(null) }}>
      <FacultyForm person={editingFaculty} onCancel={() => { setModal(null); setEditingFaculty(null) }} onSubmit={modal === 'profile' ? (event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const updated = { ...currentFaculty!, name: String(data.get('name')).trim(), email: String(data.get('email')).trim().toLowerCase(), rank: String(data.get('rank')), department: String(data.get('department')) }
        if (faculty.some((item) => item.email.toLowerCase() === updated.email && item.id !== updated.id)) { notify('That email is already in use.'); return }
        persistFaculty(faculty.map((item) => item.id === updated.id ? updated : item))
        if (!faculty.some((item) => item.id === updated.id)) persistFaculty([...faculty, updated])
        if (session.role === 'faculty') {
          saveUserProfile({
            uid: session.facultyId ?? '',
            name: updated.name,
            email: updated.email,
            role: 'faculty',
            facultyId: updated.id,
            status: 'approved',
            rank: updated.rank,
            department: updated.department,
          }).catch((error) => {
            console.error('Unable to save the faculty profile.', error)
            notify('Faculty details saved locally, but the account profile could not be updated.')
          })
        }
        setSession({ ...session, name: updated.name, email: updated.email, rank: updated.rank, department: updated.department })
        notify('Profile updated.')
        setModal(null)
      } : saveFaculty} profileOnly={modal === 'profile'} />
    </Modal>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </SharedAppLayout>
}

function ApprovalsPage({ profiles, onApprove }: { profiles: UserProfile[]; onApprove: (profile: UserProfile) => void }) {
  return <><PageHeading eyebrow="ADMINISTRATION" title="Account approvals" description="Review faculty registrations before granting access to the portal." /><section className="panel data-panel"><div className="panel-toolbar"><div><h2>Pending faculty accounts <span className="count-pill">{profiles.length}</span></h2><p>Approving an account enables its portfolio access.</p></div></div>{profiles.length === 0 ? <div className="empty-state"><div className="empty-icon"><Icon name="users" /></div><b>No pending registrations</b><span>New faculty requests will appear here.</span></div> : <div className="table-wrap"><table><thead><tr><th>FACULTY MEMBER</th><th>EMAIL</th><th>RANK</th><th>DEPARTMENT</th><th>REGISTERED</th><th>ACTION</th></tr></thead><tbody>{profiles.map((profile) => <tr key={profile.uid}><td><div className="person-cell"><div className="avatar small">{profile.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</div><div><b>{profile.name}</b><span>Pending approval</span></div></div></td><td>{profile.email}</td><td>{profile.rank ?? '—'}</td><td>{profile.department ?? '—'}</td><td>{profile.createdAt ? new Date(profile.createdAt).toLocaleDateString() : '—'}</td><td><button className="btn btn-primary btn-small" onClick={() => onApprove(profile)}>Approve account</button></td></tr>)}</tbody></table></div>}</section></>
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1><p>{description}</p></div>{action && <div className="heading-action">{action}</div>}</div>
}
function StatCard({ label, value, detail, icon, tone, progress }: { label: string; value: string | number; detail: string; icon: string; tone: string; progress?: number }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon name={icon} size={19} /></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-detail">{progress !== undefined ? <div className="mini-progress"><i style={{ width: `${progress}%` }} /></div> : null}{detail}</div></div>
}
function Dashboard({ isAdmin, faculty, files, completion, statusOf, onNavigate, onSelectFaculty }: { isAdmin: boolean; faculty: Faculty[]; files: PortfolioFile[]; completion: (id: string) => number; statusOf: (id: string) => Status; onNavigate: (page: string) => void; onSelectFaculty: (id: string) => void }) {
  const completed = faculty.filter((person) => statusOf(person.id) === 'Submitted').length
  const inProgress = faculty.filter((person) => statusOf(person.id) === 'Incomplete').length
  const pending = faculty.filter((person) => statusOf(person.id) === 'Pending').length
  const avg = faculty.length ? Math.round(faculty.reduce((sum, person) => sum + completion(person.id), 0) / faculty.length) : 0
  const recent = [...files].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5)
  const title = isAdmin ? 'Good morning, Administrator' : `Welcome back, ${faculty[0]?.name.split(' ')[0] ?? 'Faculty'}`
  return <><PageHeading eyebrow={new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()} title={title} description={isAdmin ? 'Here’s what’s happening with faculty portfolios across Bulan Campus.' : 'Here’s an overview of your faculty portfolio and recent activity.'} action={<button className="btn btn-outline" onClick={() => onNavigate('Reports')}><Icon name="report" size={16} /> View reports</button>} />
    <div className="stats-grid">{isAdmin && <StatCard label="Total faculty" value={faculty.length} detail="Registered at Bulan Campus" icon="users" tone="blue" />}<StatCard label={isAdmin ? 'Completed portfolios' : 'Portfolio records'} value={isAdmin ? completed : files.length} detail={isAdmin ? 'All requirements submitted' : 'Categories with a document'} icon="folder" tone="green" /><StatCard label={isAdmin ? 'Pending submissions' : 'Pending requirements'} value={isAdmin ? pending : 17 - files.length} detail={isAdmin ? 'No documents submitted' : 'Categories to complete'} icon="calendar" tone="amber" /><StatCard label={isAdmin ? 'In progress' : 'In-progress submissions'} value={isAdmin ? inProgress : files.length} detail={isAdmin ? 'Submissions underway' : 'Documents submitted'} icon="chart" tone="purple" progress={!isAdmin ? avg : undefined} /></div>
    <div className="dashboard-grid"><section className="panel overview-panel"><div className="panel-heading"><div><h2>{isAdmin ? 'Faculty submission overview' : 'Portfolio completion'}</h2><p>{isAdmin ? 'Latest portfolio status for registered faculty.' : 'Your requirements at a glance.'}</p></div><button className="link-button" onClick={() => onNavigate(isAdmin ? 'Manage Faculty' : 'My Portfolio')}>View all <span>→</span></button></div>
      {isAdmin ? <div className="table-wrap"><table><thead><tr><th>FACULTY MEMBER</th><th>ACADEMIC RANK</th><th>DEPARTMENT</th><th>COMPLETION</th><th>STATUS</th><th /></tr></thead><tbody>{faculty.slice(0, 5).map((person) => <tr key={person.id}><td><PersonCell person={person} /></td><td>{person.rank}</td><td>{person.department}</td><td><CompletionCell value={completion(person.id)} /></td><td><StatusBadge status={statusOf(person.id)} /></td><td><button className="row-action" aria-label={`View ${person.name}`} onClick={() => { onSelectFaculty(person.id); onNavigate('Faculty Portfolios') }}><Icon name="eye" size={16} /></button></td></tr>)}</tbody></table></div>
      : <><div className="completion-display"><div className="donut" style={{ '--percent': `${completion(faculty[0]?.id ?? '')}%` } as React.CSSProperties}><div><b>{completion(faculty[0]?.id ?? '')}%</b><span>complete</span></div></div><div className="completion-copy"><h3>Keep up the great work!</h3><p>You’ve submitted {files.length} of {categories.length} portfolio categories.</p><button className="btn btn-primary btn-small" onClick={() => onNavigate('My Portfolio')}>Continue portfolio <span>→</span></button></div></div><div className="category-progress"><div className="progress-row"><span>Submitted</span><b>{files.length}</b><div><i style={{ width: `${completion(faculty[0]?.id ?? '')}%` }} /></div></div><div className="progress-row pending-row"><span>Remaining</span><b>{Math.max(0, categories.length - files.length)}</b><div><i style={{ width: `${100 - completion(faculty[0]?.id ?? '')}%` }} /></div></div></div></>}
    </section><section className="panel activity-panel"><div className="panel-heading"><div><h2>{isAdmin ? 'Recent submissions' : 'Recent activity'}</h2><p>{isAdmin ? 'Latest faculty document uploads.' : 'Your latest portfolio updates.'}</p></div></div><div className="activity-list">{recent.length ? recent.map((file, index) => <div className="activity-item" key={`${file.facultyId}-${file.category}`}><div className={`activity-dot dot-${index % 4}`}><Icon name="upload" size={15} /></div><div className="activity-info"><b>{isAdmin ? faculty.find((person) => person.id === file.facultyId)?.name : file.category}</b><span>{isAdmin ? file.category : file.fileName}</span></div><time>{relativeDate(file.updatedAt)}</time></div>) : <EmptyState title="No activity yet" text="Uploaded documents will appear here." />}</div><button className="activity-footer" onClick={() => onNavigate(isAdmin ? 'Faculty Portfolios' : 'My Portfolio')}>See all portfolio activity <span>→</span></button></section></div>
  </>
}

function PersonCell({ person }: { person: Faculty }) { return <div className="person-cell"><div className="avatar small">{person.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</div><div><b>{person.name}</b><span>{person.email}</span></div></div> }
function CompletionCell({ value }: { value: number }) { return <div className="completion-cell"><div className="table-progress"><i style={{ width: `${value}%` }} /></div><span>{value}%</span></div> }
function StatusBadge({ status }: { status: Status }) { return <span className={`status-badge ${status.toLowerCase()}`}><i />{status}</span> }
function PortfolioReviewBadge({ status }: { status?: PortfolioReviewStatus }) {
  const value = status ?? 'pending'
  const label = value === 'approved' ? 'Approved' : value === 'revision_requested' ? 'Revision requested' : 'Awaiting review'
  return <span className={`status-badge review-${value}`}><i />{label}</span>
}
function PortfolioReviewControls({ file, onReview }: { file: PortfolioFile; onReview: (file: PortfolioFile, status: PortfolioReviewStatus, note: string) => Promise<boolean> }) {
  const [note, setNote] = useState(file.reviewNote ?? '')
  const [saving, setSaving] = useState(false)
  const noteId = `review-note-${encodeURIComponent(`${file.facultyId}-${file.category}`)}`
  const submitReview = async (status: PortfolioReviewStatus) => {
    setSaving(true)
    try {
      if (await onReview(file, status, note)) setNote(status === 'approved' ? '' : note.trim())
    } finally {
      setSaving(false)
    }
  }
  return <div className="portfolio-review-controls">
    <label htmlFor={noteId}>Revision note <span>Required to request changes; visible to faculty</span></label>
    <textarea id={noteId} value={note} maxLength={1000} placeholder="Explain what needs to be corrected or added." onChange={(event) => setNote(event.target.value)} />
    <div className="portfolio-review-actions">
      <button className="btn btn-primary btn-small" disabled={saving} onClick={() => submitReview('approved')}>{saving ? 'Saving…' : 'Approve document'}</button>
      <button className="btn btn-outline btn-small revision-button" disabled={saving || !note.trim()} onClick={() => submitReview('revision_requested')}>{saving ? 'Saving…' : 'Request revision'}</button>
    </div>
  </div>
}
function relativeDate(value: string) { const days = Math.floor((Date.now() - new Date(value).getTime()) / 86400000); return days < 1 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago` }
function EmptyState({ title, text }: { title: string; text: string }) { return <div className="empty-state"><div className="empty-icon"><Icon name="folder" size={20} /></div><b>{title}</b><span>{text}</span></div> }

function FacultyPage({ faculty, search, setSearch, onAdd, onEdit, onDelete, onView, completion, statusOf }: { faculty: Faculty[]; search: string; setSearch: (value: string) => void; onAdd: () => void; onEdit: (person: Faculty) => void; onDelete: (person: Faculty) => void; onView: (id: string) => void; completion: (id: string) => number; statusOf: (id: string) => Status }) {
  return <><PageHeading eyebrow="PEOPLE & ACCOUNTS" title="Manage faculty" description="Add, update, and manage faculty accounts for Bulan Campus." action={<button className="btn btn-primary" onClick={onAdd}><Icon name="plus" size={16} /> Add faculty member</button>} /><section className="panel data-panel"><div className="panel-toolbar"><div><h2>Faculty directory <span className="count-pill">{faculty.length}</span></h2><p>Faculty records and portfolio progress.</p></div><div className="search-box"><Icon name="search" size={16} /><input placeholder="Search faculty..." value={search} onChange={(event) => setSearch(event.target.value)} /></div></div><div className="table-wrap"><table><thead><tr><th>FACULTY MEMBER</th><th>ACADEMIC RANK</th><th>DEPARTMENT</th><th>PORTFOLIO COMPLETION</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{faculty.map((person) => <tr key={person.id}><td><PersonCell person={person} /></td><td>{person.rank}</td><td>{person.department}</td><td><CompletionCell value={completion(person.id)} /></td><td><StatusBadge status={statusOf(person.id)} /></td><td><div className="table-actions"><button className="row-action" title="View portfolio" onClick={() => onView(person.id)}><Icon name="eye" size={16} /></button><button className="row-action" title="Edit faculty" onClick={() => onEdit(person)}><Icon name="edit" size={16} /></button><button className="row-action danger-action" title="Delete faculty" onClick={() => onDelete(person)}><Icon name="trash" size={16} /></button></div></td></tr>)}</tbody></table>{faculty.length === 0 && <EmptyState title="No faculty found" text="Try another search or add a new faculty member." />}</div><div className="table-foot">Showing {faculty.length} faculty member{faculty.length === 1 ? '' : 's'} <span>Updated just now</span></div></section></>
}

function PortfolioPage({ faculty, files, isAdmin, selectedFaculty, uploadingCategories, onSelectFaculty, onUpload, onRemove, onReview, onOpenFaculty }: { faculty: Faculty[]; files: PortfolioFile[]; isAdmin: boolean; selectedFaculty: string; uploadingCategories: Set<string>; onSelectFaculty: (id: string) => void; onUpload: (id: string, category: string, input: HTMLInputElement) => void; onRemove: (file: PortfolioFile) => void; onReview: (file: PortfolioFile, status: PortfolioReviewStatus, note: string) => Promise<boolean>; onOpenFaculty: (id: string) => void }) {
  const person = faculty.find((item) => item.id === selectedFaculty) ?? faculty[0]
  const personFiles = person ? files.filter((file) => file.facultyId === person.id) : []
  const getFile = (category: string) => personFiles.find((file) => file.category === category)
  const pct = person ? Math.round(personFiles.length / categories.length * 100) : 0
  const pendingReviewCount = personFiles.filter((file) => !file.reviewStatus || file.reviewStatus === 'pending').length
  return <><PageHeading eyebrow="SUBMISSIONS & DOCUMENTS" title={isAdmin ? 'Faculty portfolios' : 'My portfolio'} description={isAdmin ? 'Review each faculty document, approve it, or request a revision with feedback.' : 'Upload and manage your supporting portfolio documents.'} action={isAdmin && <button className="btn btn-outline" onClick={() => window.print()}><Icon name="download" size={16} /> Print summary</button>} />
    {isAdmin && <div className="panel portfolio-filter"><label htmlFor="faculty-picker">Viewing portfolio for</label><select id="faculty-picker" value={person?.id ?? ''} onChange={(event) => onSelectFaculty(event.target.value)}>{faculty.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.department}</option>)}</select>{person && <button className="link-button" onClick={() => onOpenFaculty(person.id)}>Faculty record →</button>}</div>}
    {person ? <><div className="portfolio-summary"><div className="portfolio-person"><div className="avatar">{person.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</div><div><b>{person.name}</b><span>{person.rank} <i>·</i> {person.department}</span></div></div><div className="summary-completion"><span>{personFiles.length} of {categories.length} categories</span><b>{pct}% complete</b><div className="table-progress"><i style={{ width: `${pct}%` }} /></div></div></div>
      <section className="panel category-panel">
        <div className="panel-heading">
          <div><h2>Portfolio categories</h2><p>{isAdmin ? `${pendingReviewCount} document${pendingReviewCount === 1 ? '' : 's'} awaiting review.` : 'Accepted formats: PDF, DOC, DOCX, XLS, XLSX, JPG, PNG · Files up to 2 GB'}</p></div>
          <span className="category-count">{personFiles.length}/{categories.length} submitted</span>
        </div>
        <div className="category-list">{categories.map((category, index) => {
          const file = getFile(category)
          const uploadKey = `${person.id}:${category}`
          const isUploading = uploadingCategories.has(uploadKey)
          return <div className="category-review-group" key={category}>
            <div className="category-row" aria-busy={isUploading}>
              <div className="category-number">{String(index + 1).padStart(2, '0')}</div>
              <div className={`category-file-icon ${file ? 'has-file' : ''}`}><Icon name={file ? 'report' : 'folder'} size={17} /></div>
              <div className="category-info">
                <b>{category}</b>
                <span>{isUploading ? 'Uploading document…' : file ? <>{file.fileName} <i>·</i> Submitted {relativeDate(file.updatedAt).toLowerCase()}</> : 'No document uploaded'}</span>
                {!isAdmin && file?.reviewStatus === 'revision_requested' && file.reviewNote && <span className="revision-feedback">Revision requested: {file.reviewNote}</span>}
              </div>
              {isUploading
                ? <span className="status-badge uploading-status" role="status"><i />Uploading</span>
                : file ? <PortfolioReviewBadge status={file.reviewStatus} /> : <StatusBadge status="Pending" />}
              <div className="category-actions">
                {file?.dataUrl && <><a className="row-action" href={file.dataUrl} target="_blank" rel="noreferrer" title="View document" aria-label={`View ${category} document`}><Icon name="eye" size={16} /></a><a className="row-action" href={file.dataUrl} download={file.fileName} title="Download document" aria-label={`Download ${category} document`}><Icon name="download" size={16} /></a></>}
                {file && <button className="row-action danger-action" title="Delete document" onClick={() => onRemove(file)}><Icon name="trash" size={16} /></button>}
                {!isAdmin && <label className={`btn btn-upload ${isUploading ? 'uploading' : ''}`} aria-disabled={isUploading}><Icon name={isUploading ? 'upload' : file ? 'edit' : 'upload'} size={14} />{isUploading ? 'Uploading…' : file ? 'Replace' : 'Upload'}<input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png" disabled={isUploading} onChange={(event) => onUpload(person.id, category, event.currentTarget)} /></label>}
              </div>
            </div>
            {isAdmin && file && <PortfolioReviewControls key={`${file.updatedAt}:${file.reviewedAt ?? ''}`} file={file} onReview={onReview} />}
          </div>
        })}</div>
      </section>
      {isAdmin && <section className="panel compact-summary"><div className="panel-heading"><div><h2>Faculty portfolio summary</h2><p>Submission overview for the selected faculty member.</p></div></div><div className="table-wrap"><table><thead><tr><th>NO.</th><th>NAME OF FACULTY</th><th>ACADEMIC RANK</th><th>PORTFOLIO CATEGORIES</th><th>SUBMISSION STATUS</th><th>ACTION</th></tr></thead><tbody><tr><td>01</td><td>{person.name}</td><td>{person.rank}</td><td>{personFiles.length} / {categories.length}</td><td><StatusBadge status={personFiles.length === categories.length ? 'Submitted' : personFiles.length ? 'Incomplete' : 'Pending'} /></td><td><button className="row-action" onClick={() => onOpenFaculty(person.id)}><Icon name="eye" size={16} /></button></td></tr></tbody></table></div></section>}
    </> : <EmptyState title="No portfolio available" text={isAdmin ? 'Create a faculty account to start managing portfolios.' : 'Your faculty profile is not available yet. Please contact your administrator.'} />}</>
}

function AnalyticsPage({ faculty, files, completion, statusOf, isAdmin }: { faculty: Faculty[]; files: PortfolioFile[]; completion: (id: string) => number; statusOf: (id: string) => Status; isAdmin: boolean }) {
  const completeCount = faculty.filter((person) => statusOf(person.id) === 'Submitted').length
  const pendingCount = faculty.filter((person) => statusOf(person.id) === 'Pending').length
  const inProgressCount = faculty.filter((person) => statusOf(person.id) === 'Incomplete').length
  const average = faculty.length ? Math.round(faculty.reduce((sum, person) => sum + completion(person.id), 0) / faculty.length) : 0
  const deptStats = departments.map((department) => ({ department, count: faculty.filter((person) => person.department === department).length, submitted: faculty.filter((person) => person.department === department).reduce((sum, person) => sum + files.filter((file) => file.facultyId === person.id).length, 0) }))
  const trend = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(new Date().getFullYear(), new Date().getMonth() - 11 + index, 1)
    const count = files.filter((file) => {
      const updated = new Date(file.updatedAt)
      return updated.getFullYear() === date.getFullYear() && updated.getMonth() === date.getMonth()
    }).length
    return { label: date.toLocaleDateString('en-US', { month: 'short' }), count }
  })
  const trendPeak = Math.max(1, ...trend.map((item) => item.count))
  return <><PageHeading eyebrow="INSIGHTS & PERFORMANCE" title={isAdmin ? 'Analytics dashboard' : 'My analytics'} description={isAdmin ? 'A campus-wide view of faculty portfolio progress and submissions.' : 'Track your portfolio completion and submission progress.'} action={<div className="period-select"><Icon name="calendar" size={15} /><select aria-label="Academic year"><option>AY 2025–2026</option><option>AY 2024–2025</option></select></div>} />
    <div className="stats-grid analytics-stats"><StatCard label="Overall completion" value={`${average}%`} detail="Average portfolio completion" icon="chart" tone="blue" progress={average} />{isAdmin && <StatCard label="Faculty members" value={faculty.length} detail="Registered at Bulan Campus" icon="users" tone="purple" />}<StatCard label="Completed submissions" value={completeCount} detail="All 17 categories submitted" icon="folder" tone="green" /><StatCard label="Pending submissions" value={pendingCount} detail="No documents submitted" icon="calendar" tone="amber" /><StatCard label="In progress" value={inProgressCount} detail="Portfolio submissions underway" icon="upload" tone="purple" /></div>
    <div className="analytics-grid"><section className="panel chart-panel"><div className="panel-heading"><div><h2>Portfolio submission trends</h2><p>Document uploads over the last 12 months</p></div><span className="chart-legend"><i /> Documents submitted</span></div><div className="bar-chart"><div className="chart-y-labels"><span>{trendPeak}</span><span>{Math.round(trendPeak * .75)}</span><span>{Math.round(trendPeak * .5)}</span><span>{Math.round(trendPeak * .25)}</span><span>0</span></div><div className="chart-bars">{trend.map((item) => <div className="chart-column" key={item.label}><div className="bar-track"><i style={{ height: `${item.count ? Math.max(4, item.count / trendPeak * 100) : 0}%` }} title={`${item.count} documents`} /></div><span>{item.label}</span></div>)}</div></div></section>
      <section className="panel chart-panel completion-chart"><div className="panel-heading"><div><h2>Faculty completion</h2><p>Portfolio completion by faculty</p></div></div>{faculty.length ? <div className="faculty-bars">{faculty.slice(0, 6).map((person) => <div className="faculty-bar-row" key={person.id}><span>{person.name.split(' ').slice(0, 2).join(' ')}</span><div className="table-progress"><i style={{ width: `${completion(person.id)}%` }} /></div><b>{completion(person.id)}%</b></div>)}</div> : <EmptyState title="No faculty data yet" text="Add a faculty member to view analytics." />}</section></div>
    <section className="panel department-panel"><div className="panel-heading"><div><h2>Department submission statistics</h2><p>Portfolio document submissions grouped by department.</p></div></div><div className="table-wrap"><table><thead><tr><th>DEPARTMENT</th><th>FACULTY MEMBERS</th><th>DOCUMENTS SUBMITTED</th><th>AVERAGE COMPLETION</th><th>SUBMISSION RATE</th></tr></thead><tbody>{deptStats.map((item) => { const people = faculty.filter((person) => person.department === item.department); const rate = people.length ? Math.round(people.reduce((sum, person) => sum + completion(person.id), 0) / people.length) : 0; return <tr key={item.department}><td><b>{item.department}</b></td><td>{people.length}</td><td>{item.submitted}</td><td>{rate}%</td><td><CompletionCell value={rate} /></td></tr> })}</tbody></table></div></section>
  </>
}

function ReportsPage({ faculty, files, statusOf }: { faculty: Faculty[]; files: PortfolioFile[]; statusOf: (id: string) => Status }) {
  const [reportType, setReportType] = useState('Faculty portfolio summary')
  const [period, setPeriod] = useState('AY 2025–2026')
  const [selectedFacultyId, setSelectedFacultyId] = useState(faculty[0]?.id ?? '')
  const [generated, setGenerated] = useState(false)
  const reportFaculty = reportType === 'Individual faculty portfolio report' ? faculty.filter((person) => person.id === selectedFacultyId) : faculty
  const reportRows: { name: string; rank: string; department: string; category: string; status: Status }[] = reportFaculty.flatMap((person) => {
    const own = files.filter((file) => file.facultyId === person.id)
    if (reportType === 'Faculty portfolio completion report' || reportType === 'Department portfolio submission report') return [{ name: person.name, rank: person.rank, department: person.department, category: 'All categories', status: statusOf(person.id) }]
    return categories.map((category) => ({ name: person.name, rank: person.rank, department: person.department, category, status: own.some((file) => file.category === category) ? 'Submitted' : 'Pending' }))
  })
  const generate = () => setGenerated(true)
  const exportCsv = () => {
    const header = ['Faculty Name', 'Academic Rank', 'Department', 'Portfolio Category', 'Submission Status', 'Academic Year']
    const rows = reportRows.map((row) => [row.name, row.rank, row.department, row.category, row.status, period])
    const csv = [header, ...rows].map((row) => row.map((field) => `"${String(field).replaceAll('"', '""')}"`).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'sorsu-faculty-portfolio-report.csv'
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <>
      <PageHeading eyebrow="REPORTS & EXPORTS" title="Reports" description="Generate and export structured faculty portfolio reports." />
      <section className="panel report-generator">
        <div className="report-icon"><Icon name="report" size={22} /></div>
        <div className="report-generator-copy"><h2>Build a portfolio report</h2><p>Choose the report and academic period to get started.</p></div>
        <div className="report-options">
          <label>Report type
            <select value={reportType} onChange={(event) => { setReportType(event.target.value); setGenerated(false) }}>
              <option>Faculty portfolio summary</option>
              <option>Individual faculty portfolio report</option>
              <option>Faculty portfolio completion report</option>
              <option>Department portfolio submission report</option>
            </select>
          </label>
          {reportType === 'Individual faculty portfolio report' && (
            <label>Faculty member
              <select value={selectedFacultyId} onChange={(event) => { setSelectedFacultyId(event.target.value); setGenerated(false) }}>
                {faculty.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
              </select>
            </label>
          )}
          <label>Academic year / semester
            <select value={period} onChange={(event) => { setPeriod(event.target.value); setGenerated(false) }}>
              <option>AY 2025–2026</option>
              <option>1st Semester, AY 2025–2026</option>
              <option>2nd Semester, AY 2025–2026</option>
              <option>Summer, AY 2025–2026</option>
              <option>AY 2024–2025</option>
            </select>
          </label>
          <button className="btn btn-primary" onClick={generate}>Generate report <span>→</span></button>
        </div>
      </section>
      <section className="panel report-results">
        <div className="panel-heading">
          <div>
            <h2>{generated ? reportType : 'Report preview'} <span className="count-pill">{generated ? reportRows.length : 0}</span></h2>
            <p>{generated ? `${period} · Generated ${new Date().toLocaleDateString()}` : 'Your generated report will appear here.'}</p>
          </div>
          {generated && (
            <div className="report-actions">
              <button className="btn btn-outline btn-small" onClick={exportCsv}><Icon name="download" size={15} /> Export Excel / CSV</button>
              <button className="btn btn-primary btn-small" onClick={() => window.print()}><Icon name="report" size={15} /> Download PDF / Print</button>
            </div>
          )}
        </div>
        {generated ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>FACULTY NAME</th><th>ACADEMIC RANK</th><th>DEPARTMENT</th><th>PORTFOLIO CATEGORY</th><th>SUBMISSION STATUS</th></tr></thead>
              <tbody>{reportRows.map((row, index) => <tr key={`${row.name}-${row.category}-${index}`}><td>{row.name}</td><td>{row.rank}</td><td>{row.department}</td><td>{row.category}</td><td><StatusBadge status={row.status} /></td></tr>)}</tbody>
            </table>
          </div>
        ) : (
          <div className="report-empty">
            <div className="report-empty-icon"><Icon name="report" size={24} /></div>
            <b>No report generated yet</b>
            <span>Select a report type and academic period, then generate your report.</span>
          </div>
        )}
      </section>
    </>
  )
}

function ProfilePage({ person, onEdit }: { person: Faculty; onEdit: () => void }) {
  return <><PageHeading eyebrow="ACCOUNT SETTINGS" title="My profile" description="View and update your faculty information." action={<button className="btn btn-primary" onClick={onEdit}><Icon name="edit" size={16} /> Edit profile</button>} /><section className="panel profile-card"><div className="profile-cover" /><div className="profile-main"><div className="avatar profile-avatar">{person.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</div><div className="profile-heading"><h2>{person.name}</h2><span>{person.rank} <i>·</i> {person.department}</span></div><span className="profile-member">FACULTY MEMBER</span></div><div className="profile-details"><div><span>Full name</span><b>{person.name}</b></div><div><span>Email address</span><b>{person.email}</b></div><div><span>Academic rank</span><b>{person.rank}</b></div><div><span>Department</span><b>{person.department}</b></div><div><span>Campus</span><b>SorSU · Bulan Campus</b></div><div><span>Account role</span><b>Faculty member</b></div></div><div className="profile-note"><Icon name="lock" size={16} /><span>For account security, contact your administrator to change your password.</span></div></section></>
}

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) { return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal" role="dialog" aria-modal="true" aria-label={title}><div className="modal-header"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" /></button></div>{children}</section></div> }
function FacultyForm({ person, onSubmit, onCancel, profileOnly = false }: { person: Faculty | null; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onCancel: () => void; profileOnly?: boolean }) {
  return <form className="faculty-form" onSubmit={onSubmit}><label>Full name<input name="name" defaultValue={person?.name} placeholder="e.g. Maria Lourdes Reyes" minLength={3} required /></label><label>Email address<input name="email" type="email" defaultValue={person?.email} placeholder="name@sorsu.edu.ph" required /></label><div className="form-grid"><label>Academic rank<select name="rank" defaultValue={person?.rank ?? ''} required><option value="" disabled>Select rank</option>{ranks.map((rank) => <option key={rank}>{rank}</option>)}</select></label><label>Department<select name="department" defaultValue={person?.department ?? ''} required><option value="" disabled>Select department</option>{departments.map((dept) => <option key={dept}>{dept}</option>)}</select></label></div>{!person && !profileOnly && <p className="form-hint">A temporary password will be assigned: <b>faculty123</b></p>}<div className="modal-actions"><button type="button" className="btn btn-outline" onClick={onCancel}>Cancel</button><button type="submit" className="btn btn-primary">{profileOnly ? 'Save changes' : person ? 'Save changes' : 'Add faculty member'}</button></div></form>
}

export default App
