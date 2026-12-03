import { useState, type FormEvent } from 'react'
import { departments, ranks } from '../../constants'
import { requestPasswordReset } from '../../firebase'
import { Icon } from '../Icon'

export function LoginScreen({ onLogin, onRegister, notify, toast }: { onLogin: (event: FormEvent<HTMLFormElement>) => void; onRegister: (event: FormEvent<HTMLFormElement>) => void; notify: (message: string) => void; toast: string }) {
  const [register, setRegister] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [forgot, setForgot] = useState(false)

  return <div className="auth-page">
    <div className="auth-layout">
      <section className="auth-welcome"><div className="auth-brand"><img className="brand-mark-logo" src="/graduate-analytics-logo.png" alt="Graduate analytics dashboard logo" /><div><b>Sorsogon State University</b><span>Bulan Campus · Faculty Services</span></div></div><div className="welcome-tag">FACULTY SERVICES PORTAL</div><h1>Your work.<br /><span>Your impact.</span></h1><p>A simpler way to manage your faculty portfolio, track submissions, and celebrate the work you do at SorSU.</p><div className="welcome-stats"><div><b>17</b><span>Portfolio categories</span></div><div><b>One place</b><span>For your faculty records</span></div></div><div className="welcome-decoration" /></section>
      <section className="auth-card">
        <div className="auth-heading"><div className="card-overline">{register ? 'JOIN YOUR CAMPUS' : 'WELCOME BACK'}</div><h2>{register ? 'Create your account' : forgot ? 'Reset your password' : 'Sign in to your account'}</h2><p>{register ? 'Enter your faculty details to get started.' : forgot ? 'Enter your faculty email to request a reset.' : 'Enter your credentials to continue.'}</p></div>
        {forgot ? <form onSubmit={async (event) => { event.preventDefault(); const email = String(new FormData(event.currentTarget).get('email')).trim(); try { await requestPasswordReset(email); notify('Password reset instructions were sent to your email.'); setForgot(false) } catch (error) { console.error('Password reset failed.', error); notify('Could not send reset instructions for that email.') } }}>
          <label>Faculty email<input type="email" name="email" placeholder="name@sorsu.edu.ph" required /></label><button className="btn btn-primary btn-full" type="submit">Request password reset</button><button type="button" className="text-button centered" onClick={() => setForgot(false)}>Back to sign in</button>
        </form> : register ? <form onSubmit={onRegister}>
          <label>Full name<input name="name" placeholder="e.g. Maria Lourdes Reyes" required minLength={3} /></label>
          <label>Faculty email<input type="email" name="email" placeholder="name@sorsu.edu.ph" required /></label>
          <div className="form-grid"><label>Academic rank<select name="rank" defaultValue="" required><option value="" disabled>Select rank</option>{ranks.map((rank) => <option key={rank}>{rank}</option>)}</select></label><label>Department<select name="department" defaultValue="" required><option value="" disabled>Select department</option>{departments.map((department) => <option key={department}>{department}</option>)}</select></label></div>
          <label>Create password<input type="password" name="password" placeholder="At least 8 characters" minLength={8} required /></label>
          <button className="btn btn-primary btn-full" type="submit">Create faculty account <span>→</span></button><button type="button" className="text-button centered" onClick={() => setRegister(false)}>Already have an account? Sign in</button>
        </form> : <form onSubmit={onLogin}>
          <label>Email address<input type="email" name="email" placeholder="name@sorsu.edu.ph" autoComplete="username" required /></label>
          <label>Password<div className="password-wrap"><input type={showPassword ? 'text' : 'password'} name="password" placeholder="Enter your password" autoComplete="current-password" required /><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide' : 'Show'}</button></div></label>
          <div className="form-options"><label className="check-label"><input type="checkbox" name="remember" /> Remember me</label><button className="text-button" type="button" onClick={() => setForgot(true)}>Forgot password?</button></div>
          <button className="btn btn-primary btn-full" type="submit">Sign in <span>→</span></button><div className="auth-divider"><span>NEW TO THE PORTAL?</span></div><button type="button" className="btn btn-outline btn-full" onClick={() => setRegister(true)}>Create a faculty account</button>
        </form>}
      </section>
    </div>
    <footer className="auth-footer"><span>© 2025 Sorsogon State University · Bulan Campus</span><span>For faculty use only</span></footer>
    {toast && <div className="toast">{toast}</div>}
  </div>
}

export function PendingApprovalScreen({ email, onCheck, onLogout, toast }: { email: string; onCheck: () => void; onLogout: () => void; toast: string }) {
  return <div className="auth-page">
    <div className="auth-brand"><img className="brand-mark-logo" src="/graduate-analytics-logo.png" alt="Graduate analytics dashboard logo" /><div><b>Sorsogon State University</b><span>Bulan Campus · Faculty Services</span></div></div>
    <main className="approval-wait"><section className="auth-card" aria-live="polite"><div className="approval-mark"><Icon name="users" size={25} /></div><div className="card-overline">FACULTY ACCOUNT</div><h1>Awaiting approval</h1><p>Your registration for <b>{email}</b> was received. An administrator must approve your account before you can access the faculty portal.</p><div className="approval-status"><i /> Pending administrator review</div><button className="btn btn-primary btn-full" onClick={onCheck}>Check approval status</button><button className="text-button centered" onClick={onLogout}>Sign out</button></section></main>
    <footer className="auth-footer"><span>© 2025 Sorsogon State University · Bulan Campus</span><span>For faculty use only</span></footer>{toast && <div className="toast" role="status">{toast}</div>}
  </div>
}
