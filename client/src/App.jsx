import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from './auth/AuthContext.jsx';
import { mockMode, errorMessage } from './api/index.js';
import { Notice } from './components/Common.jsx';
import AuthPage from './pages/AuthPage.jsx';
import StudentPage from './pages/StudentPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Venues from './pages/Venues.jsx';
import Sessions from './pages/Sessions.jsx';
function Protected({ role }) {
  const auth = useAuth();
  if (auth.loading) return <div className="loading">Opening your workspace…</div>;
  if (auth.error) return <div className="loading"><Notice>{auth.error}</Notice><button onClick={auth.refresh}>Retry connection</button></div>;
  if (!auth.user) return <Navigate to="/login" replace />;
  if (role && auth.user.role !== role) return <Navigate to="/" replace />;
  return <Outlet />;
}
function Layout() {
  const { user, logout } = useAuth();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    try { await logout(); } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }
  return <div className="app-shell">
    <aside className="sidebar">
      <NavLink to="/" className="brand"><span className="brand-mark">P</span><span>PTC<span className="brand-sub">Attendance</span></span></NavLink>
      <nav aria-label="Main navigation">
        {user.role === 'admin' ? <>
          <NavLink to="/admin" end>Overview</NavLink><NavLink to="/admin/sessions">Sessions</NavLink><NavLink to="/admin/venues">Venues</NavLink>
        </> : <NavLink to="/student">My attendance</NavLink>}
      </nav>
      <div className="profile"><strong>{user.name}</strong><span>{user.role}</span><button className="secondary" disabled={busy} onClick={signOut}>Sign out</button></div>
    </aside>
    <main className="main-content">
      {mockMode && <div className="mock-banner">Preview mode · Sample data · Attendance and email are simulated</div>}
      <Notice>{error}</Notice><Outlet />
    </main>
  </div>;
}
function Home() {
  const { user } = useAuth();
  return <Navigate to={user.role === 'admin' ? '/admin' : '/student'} replace />;
}
export default function App() {
  return <Routes>
    <Route path="/login" element={<AuthPage />} />
    <Route path="/register" element={<AuthPage register />} />
    <Route element={<Protected />}><Route element={<Layout />}>
      <Route index element={<Home />} />
      <Route element={<Protected role="student" />}><Route path="/student" element={<StudentPage />} /></Route>
      <Route element={<Protected role="admin" />}>
        <Route path="/admin" element={<Dashboard />} />
        <Route path="/admin/venues" element={<Venues />} />
        <Route path="/admin/sessions" element={<Sessions />} />
      </Route>
    </Route></Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
