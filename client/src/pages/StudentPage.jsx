import { useEffect, useState } from 'react';
import { useLoad } from '../hooks/useLoad.js';
import { useLocation } from '../hooks/useLocation.js';
import { api, errorMessage } from '../api/index.js';
import { Notice, Pagination, SessionCard, formatTime } from '../components/Common.jsx';
export default function StudentPage() {
  const [page, setPage] = useState(1);
  const [state, setState] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [retryAt, setRetryAt] = useState(0);
  const [clock, setClock] = useState(Date.now());
  const { locate, locating } = useLocation();
  const data = useLoad('/sessions', { page, limit: 6, ...(state ? { state } : {}) }, 15000);
  useEffect(() => { const timer = setInterval(() => setClock(Date.now()), 1000); return () => clearInterval(timer); }, []);
  async function mark(session) {
    setBusy(session.id);
    setMessage('');
    setError('');
    try {
      const reading = await locate();
      const response = await api.post('/sessions/' + session.id + '/attendance', reading);
      setMessage('Attendance recorded for ' + session.title + ' at ' + formatTime(response.data.data.markedAt) + '.');
      data.reload();
    } catch (failure) {
      setError(errorMessage(failure));
      if (failure.response?.status === 429) setRetryAt(Date.now() + Number(failure.response.headers['retry-after'] || 60) * 1000);
      if (failure.response?.data?.error?.code === 'ALREADY_MARKED') data.reload();
    } finally { setBusy(''); }
  }
  const wait = Math.max(0, Math.ceil((retryAt - clock) / 1000));
  return <>
    <header className="page-header"><div><p className="eyebrow">Student workspace</p><h1>My attendance</h1><p className="muted">Reach the lab, allow location, and check in.</p></div><button className="secondary" onClick={data.reload}>Refresh</button></header>
    <div className="toolbar"><label>Show sessions <select value={state} onChange={event => { setState(event.target.value); setPage(1); }}><option value="">All sessions</option><option value="active">Open now</option><option value="upcoming">Upcoming</option><option value="closed">Closed</option></select></label></div>
    <Notice>{error || data.error}</Notice><Notice success>{message}</Notice>
    {wait > 0 && <p role="status">Retry available in {wait} seconds.</p>}
    {data.loading && !data.result && <p role="status">Loading sessions…</p>}
    <div className="session-grid">{data.result?.data.map(session => <SessionCard key={session.id} session={session}>
      {session.myAttendance ? <div className="checkin-success"><strong>Present</strong><span>Checked in {formatTime(session.myAttendance.markedAt)}</span></div> :
        <button disabled={Boolean(busy) || wait > 0 || session.state !== 'active'} onClick={() => mark(session)}>
          {busy === session.id ? locating ? 'Finding your location…' : 'Recording attendance…' : session.state === 'active' ? 'Mark attendance' : session.state === 'upcoming' ? 'Opens at start time' : 'Session closed'}
        </button>}
    </SessionCard>)}</div>
    {data.result?.data.length === 0 && <div className="empty"><h2>No sessions to show</h2><p>Your administrator must include you in the roster when creating a session.</p></div>}
    <Pagination meta={data.result?.meta} onPage={setPage} disabled={data.loading} />
    <p className="privacy-note">Check-in stores your coordinates, accuracy, distance, and time for attendance review. Location is requested only when you press the button.</p>
  </>;
}
