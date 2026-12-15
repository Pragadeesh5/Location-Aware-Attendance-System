import { useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useLoad } from '../hooks/useLoad.js';
import { api, errorMessage } from '../api/index.js';
import { Notice, Pagination, formatTime } from '../components/Common.jsx';
function SessionReport({ session }) {
  const [tab, setTab] = useState('present');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const base = '/sessions/' + session.id;
  const summary = useLoad(base + '/summary', {}, 10000);
  const rows = useLoad(base + '/' + (tab === 'present' ? 'present' : 'absentees'), { page, limit: 10, q }, 10000);
  const reminder = useLoad(base + '/reminders', {}, 4000);
  async function send() {
    if (!window.confirm('Send one attendance reminder to each current absentee?')) return;
    setBusy(true);
    setError('');
    try { await api.post(base + '/reminders'); reminder.reload(); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }
  const stats = summary.result?.data;
  const job = reminder.result?.data;
  const slices = stats ? [{ name: 'Present', value: stats.presentCount }, { name: 'Absent', value: stats.absentCount }] : [];
  return <>
    <Notice>{error || summary.error || rows.error || reminder.error}</Notice>
    {stats && <div className="stats-grid">
      {[['Total students', stats.totalStudents], ['Present', stats.presentCount], ['Absent', stats.absentCount], ['Attendance', stats.attendancePercentage + '%']].map(([label, value]) =>
        <div className="stat card" key={label}><span>{label}</span><strong>{value}</strong></div>)}
    </div>}
    <div className="report-grid">
      <section className="card chart-card"><h2>Attendance split</h2>
        {stats?.totalStudents > 0 ? <div className="chart" role="img" aria-label={stats.presentCount + ' present and ' + stats.absentCount + ' absent'}>
          <ResponsiveContainer width="100%" height={220}><PieChart><Pie data={slices} dataKey="value" nameKey="name" innerRadius={65} outerRadius={90} paddingAngle={2}><Cell fill="#207b65" /><Cell fill="#e3a66a" /></Pie><Tooltip /></PieChart></ResponsiveContainer>
        </div> : <div className="empty">No students in this roster.</div>}
        <div className="legend"><span><i className="dot green" />Present</span><span><i className="dot orange" />Absent</span></div>
      </section>
      <section className="card"><p className="eyebrow">Follow up</p><h2>Remind absentees</h2><p className="muted">Send a friendly email with the session details. Each session allows one reminder run.</p>
        <button onClick={send} disabled={busy || !job || job.state !== 'idle' || session.state === 'upcoming' || !stats?.absentCount}>
          {busy ? 'Queueing…' : job?.state === 'processing' ? 'Reminders in progress' : job?.state === 'completed' ? 'Reminder run completed' : 'Send reminder to absentees'}
        </button>
        {job && job.state !== 'idle' && <div className="job-grid">{['queued', 'sending', 'sent', 'failed', 'skipped', 'unknown'].map(key => <div key={key}><strong>{job[key]}</strong><span>{key}</span></div>)}</div>}
        <p className="small muted">Sent means accepted by the email provider. Unknown deliveries need manual review.</p>
      </section>
    </div>
    <section className="card table-card"><div className="table-toolbar">
      <div className="tabs">{['present', 'absent'].map(value => <button key={value} className={tab === value ? 'selected' : 'secondary'} onClick={() => { setTab(value); setPage(1); }}>{value === 'present' ? 'Present students' : 'Absent students'}</button>)}</div>
      <form className="search-form" onSubmit={event => { event.preventDefault(); setQ(search); setPage(1); }}><input aria-label="Search by name or email" placeholder="Search name or email" value={search} onChange={event => setSearch(event.target.value)} /><button className="secondary">Search</button></form>
    </div>
    <div className="table-scroll"><table><thead><tr><th>Student</th><th>Email</th>{tab === 'present' && <><th>Check-in time</th><th>Distance</th><th>Accuracy</th></>}</tr></thead><tbody>
      {rows.result?.data.map(row => <tr key={row.studentId}><td>{row.name}</td><td>{row.email}</td>{tab === 'present' && <><td>{formatTime(row.markedAt)}</td><td>{Math.round(row.distanceM)} m</td><td>{Math.round(row.accuracyM)} m</td></>}</tr>)}
      {rows.result?.data.length === 0 && <tr><td colSpan={5}>No students match this view.</td></tr>}
    </tbody></table></div>
    {rows.loading && !rows.result && <p>Loading students…</p>}
    <Pagination meta={rows.result?.meta} onPage={setPage} disabled={rows.loading} /></section>
  </>;
}
export default function Dashboard() {
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState('');
  const sessions = useLoad('/sessions', { page, limit: 20 }, 15000);
  const selected = sessions.result?.data.find(item => item.id === selectedId) || sessions.result?.data[0];
  return <>
    <header className="page-header"><div><p className="eyebrow">Admin workspace</p><h1>Attendance overview</h1><p className="muted">A clear view of who is here and who needs a reminder.</p></div></header>
    <Notice>{sessions.error}</Notice>
    <section className="session-selector card"><label>Attendance session<select value={selected?.id || ''} onChange={event => setSelectedId(event.target.value)}>{sessions.result?.data.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
      {selected && <p className="muted">{selected.venueSnapshot.name} · {formatTime(selected.startsAt)} · {selected.state}</p>}
      <Pagination meta={sessions.result?.meta} onPage={value => { setPage(value); setSelectedId(''); }} disabled={sessions.loading} />
    </section>
    {selected && <SessionReport key={selected.id} session={selected} />}
    {sessions.result?.data.length === 0 && <div className="empty"><h2>Your first session starts here</h2><p>Create a venue, register students, then create an attendance session.</p></div>}
  </>;
}
