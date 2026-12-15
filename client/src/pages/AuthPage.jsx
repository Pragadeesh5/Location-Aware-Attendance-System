import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { errorMessage, mockMode } from '../api/index.js';
import { Field, Notice } from '../components/Common.jsx';
export default function AuthPage({ register = false }) {
  const { user, submit } = useAuth();
  const [role, setRole] = useState('student');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (user) return <Navigate to="/" replace />;
  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (register) values.role = role;
    try { await submit(register ? '/auth/register' : '/auth/login', values); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }
  return <div className="auth-layout">
    <section className="auth-story">
      <div className="brand"><span className="brand-mark">P</span><span>PTC Attendance</span></div>
      <div><p className="eyebrow">College attendance</p><h1>Be present.<br />Make it count.</h1><p>A simple check-in when you reach the lab. A clear view of attendance for your team.</p></div>
      <p className="small">Your location is requested when you choose to check in.</p>
    </section>
    <section className="auth-form">
      <p className="eyebrow">Welcome to PTC Lab</p><h1>{register ? 'Create your account' : 'Welcome back'}</h1>
      <p className="muted">{register ? 'Register before your administrator creates the session.' : 'Sign in to access your attendance workspace.'}</p>
      {mockMode && <Notice success>Preview login — use admin@example.test or student@example.test with any password.</Notice>}
      <form onSubmit={handleSubmit}>
        {register && <Field label="Full name" name="name" required maxLength={100} autoComplete="name" />}
        <Field label="Email address" name="email" type="email" required autoComplete="email" />
        <Field label="Password" name="password" type="password" required minLength={register ? 10 : 1} maxLength={72} autoComplete={register ? 'new-password' : 'current-password'} />
        {register && <Field label="Account type"><select value={role} onChange={event => setRole(event.target.value)}><option value="student">Student</option><option value="admin">Admin</option></select></Field>}
        {register && role === 'admin' && <Field label="Private admin invitation" name="adminInvite" type="password" required autoComplete="off" />}
        <Notice>{error}</Notice>
        <button className="full" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
      </form>
      <p className="small">{register ? 'Already registered? ' : 'New to the lab? '}<Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create account'}</Link></p>
    </section>
  </div>;
}
