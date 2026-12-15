import { useEffect, useState } from 'react';
import { useLoad } from '../hooks/useLoad.js';
import { api, allVenues, errorMessage } from '../api/index.js';
import { Field, Notice, Pagination, SessionCard } from '../components/Common.jsx';
const blank = { title: '', venueId: '', startsAt: '', endsAt: '' };
function localTime(value) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
export default function Sessions() {
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState('');
  const [venues, setVenues] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const data = useLoad('/sessions', { page, limit: 6 }, 15000);
  useEffect(() => {
    let active = true;
    allVenues().then(items => { if (active) setVenues(items); }).catch(failure => { if (active) setError(errorMessage(failure)); });
    return () => { active = false; };
  }, []);
  function change(event) { setForm({ ...form, [event.target.name]: event.target.value }); }
  function reset() { setForm(blank); setEditing(''); }
  async function save(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const body = { ...form, startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString() };
      if (editing) await api.patch('/sessions/' + editing, body);
      else await api.post('/sessions', body);
      reset(); data.reload(); setMessage('Session saved. Registered students are included in the captured roster.');
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }
  async function remove(item) {
    if (!window.confirm('Delete the upcoming session "' + item.title + '"?')) return;
    setBusy(true); setError('');
    try {
      await api.delete('/sessions/' + item.id);
      if (editing === item.id) reset();
      if (data.result.data.length === 1 && page > 1) setPage(page - 1); else data.reload();
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }
  return <>
    <header className="page-header"><div><p className="eyebrow">Admin workspace</p><h1>Attendance sessions</h1><p className="muted">Create a check-in window for the registered student cohort.</p></div></header>
    <Notice>{error || data.error}</Notice><Notice success>{message}</Notice>
    <section className="card"><h2>{editing ? 'Edit session' : 'Create session'}</h2><form onSubmit={save}>
      <div className="two-fields"><Field label="Session title" name="title" placeholder="PTC Lab — Practical session" value={form.title} onChange={change} required maxLength={150} />
      <Field label="Venue"><select name="venueId" value={form.venueId} onChange={change} required><option value="">Choose a venue</option>{venues.map(venue => <option key={venue.id} value={venue.id}>{venue.name}</option>)}{editing && form.venueId && !venues.some(venue => venue.id === form.venueId) && <option value={form.venueId}>Archived venue — choose an active venue</option>}</select></Field></div>
      <div className="two-fields"><Field label="Start time (your local timezone)" name="startsAt" type="datetime-local" value={form.startsAt} onChange={change} required /><Field label="End time (your local timezone)" name="endsAt" type="datetime-local" value={form.endsAt} onChange={change} required /></div>
      <p className="small muted">Students must register before you create the session. The roster stays fixed. Sessions become read-only when they open.</p>
      <div className="actions"><button disabled={busy || !venues.length}>{busy ? 'Saving…' : 'Save session'}</button>{editing && <button type="button" className="secondary" onClick={reset}>Cancel edit</button>}</div>
      {!venues.length && <p>Create an active venue first.</p>}
    </form></section>
    <h2 className="section-title">Your sessions</h2>
    <div className="session-grid">{data.result?.data.map(item => <SessionCard key={item.id} session={item}>{item.state === 'upcoming' && <div className="actions"><button className="secondary" disabled={busy} onClick={() => { setEditing(item.id); setForm({ title: item.title, venueId: item.venueId, startsAt: localTime(item.startsAt), endsAt: localTime(item.endsAt) }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button><button className="danger" disabled={busy} onClick={() => remove(item)}>Delete</button></div>}</SessionCard>)}</div>
    {data.result?.data.length === 0 && <p className="empty">No sessions created yet.</p>}
    <Pagination meta={data.result?.meta} onPage={setPage} disabled={data.loading} />
  </>;
}
