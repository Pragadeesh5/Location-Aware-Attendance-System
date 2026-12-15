import { useState } from 'react';
import { useLoad } from '../hooks/useLoad.js';
import { useLocation } from '../hooks/useLocation.js';
import { api, errorMessage } from '../api/index.js';
import { Field, Notice, Pagination } from '../components/Common.jsx';
const initial = { name: 'PTC Lab', latitude: '', longitude: '', radiusM: 50 };
export default function Venues() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState('');
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const { locate, locating } = useLocation();
  const data = useLoad('/venues', { page, limit: 10, q });
  function change(event) { setForm({ ...form, [event.target.name]: event.target.value }); }
  function reset() { setEditing(''); setForm(initial); }
  async function useCurrentLocation() {
    setError('');
    try {
      const reading = await locate();
      setForm(current => ({ ...current, latitude: reading.latitude, longitude: reading.longitude }));
      setMessage('Location captured with ' + Math.round(reading.accuracyM) + ' m accuracy. Verify the lab coordinates before saving.');
    } catch (failure) { setError(errorMessage(failure)); }
  }
  async function save(event) {
    event.preventDefault();
    setBusy(true); setError(''); setMessage('');
    const body = { ...form, latitude: Number(form.latitude), longitude: Number(form.longitude), radiusM: Number(form.radiusM) };
    try {
      if (editing) await api.patch('/venues/' + editing, body);
      else await api.post('/venues', body);
      reset(); data.reload(); setMessage('Venue saved.');
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }
  async function archive(item) {
    if (!window.confirm('Archive ' + item.name + '? Existing session history will remain available.')) return;
    setBusy(true); setError('');
    try {
      await api.delete('/venues/' + item.id);
      if (editing === item.id) reset();
      if (data.result.data.length === 1 && page > 1) setPage(page - 1);
      else data.reload();
      setMessage('Venue archived.');
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }
  return <>
    <header className="page-header"><div><p className="eyebrow">Admin workspace</p><h1>Lab venues</h1><p className="muted">Set the centre point and permitted check-in radius.</p></div></header>
    <Notice>{error || data.error}</Notice><Notice success>{message}</Notice>
    <div className="manage-grid">
      <section className="card"><h2>{editing ? 'Edit venue' : 'Create venue'}</h2><form onSubmit={save}>
        <Field label="Venue name" name="name" value={form.name} onChange={change} required maxLength={100} />
        <div className="two-fields"><Field label="Latitude" type="number" name="latitude" step="any" min="-90" max="90" required value={form.latitude} onChange={change} /><Field label="Longitude" type="number" name="longitude" step="any" min="-180" max="180" required value={form.longitude} onChange={change} /></div>
        <button type="button" className="secondary" disabled={locating || busy} onClick={useCurrentLocation}>{locating ? 'Locating…' : 'Use my current location'}</button>
        <Field label="Allowed radius (meters)" type="number" name="radiusM" min="1" max="5000" required value={form.radiusM} onChange={change} />
        <p className="small muted">Capture coordinates while inside PTC Lab. Existing sessions keep their original venue settings.</p>
        <div className="actions"><button disabled={busy || locating}>{busy ? 'Saving…' : 'Save venue'}</button>{editing && <button type="button" className="secondary" onClick={reset}>Cancel edit</button>}</div>
      </form></section>
      <section className="card"><h2>Active venues</h2><form className="search-form" onSubmit={event => { event.preventDefault(); setQ(search); setPage(1); }}><input aria-label="Search venues" placeholder="Search venues" value={search} onChange={event => setSearch(event.target.value)} /><button className="secondary">Search</button></form>
        {data.result?.data.map(item => <article key={item.id} className="venue-row"><div><strong>{item.name}</strong><p className="small muted">{item.latitude}, {item.longitude} · {item.radiusM} m</p></div><div className="actions"><button className="secondary" disabled={busy} onClick={() => { setEditing(item.id); setForm({ name: item.name, latitude: item.latitude, longitude: item.longitude, radiusM: item.radiusM }); }}>Edit</button><button className="danger" disabled={busy} onClick={() => archive(item)}>Archive</button></div></article>)}
        {data.result?.data.length === 0 && <p className="empty">No venues found.</p>}
        <Pagination meta={data.result?.meta} onPage={setPage} disabled={data.loading} />
      </section>
    </div>
  </>;
}
