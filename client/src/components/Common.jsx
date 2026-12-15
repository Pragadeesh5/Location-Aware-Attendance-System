export function Notice({ children, success = false }) {
  if (!children) return null;
  return <div role={success ? 'status' : 'alert'} className={'notice ' + (success ? 'success' : 'error')}>{children}</div>;
}
export function Field({ label, children, ...props }) {
  return <label className="field"><span>{label}</span>{children || <input {...props} />}</label>;
}
export function Pagination({ meta, onPage, disabled = false }) {
  if (!meta || !meta.total) return null;
  return <div className="pagination">
    <span>{meta.total} results · Page {meta.page} of {meta.totalPages}</span>
    <div><button className="secondary" disabled={disabled || meta.page <= 1} onClick={() => onPage(meta.page - 1)}>Previous</button>
    <button className="secondary" disabled={disabled || meta.page >= meta.totalPages} onClick={() => onPage(meta.page + 1)}>Next</button></div>
  </div>;
}
export const formatTime = value => new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
export function SessionCard({ session, children }) {
  return <article className="card session-card">
    <div className="row"><span className="eyebrow">{session.venueSnapshot.name}</span><span className={'badge ' + session.state}>{session.state}</span></div>
    <h2>{session.title}</h2>
    <p>{formatTime(session.startsAt)} — {formatTime(session.endsAt)}</p>
    <p className="muted">Check in within {session.venueSnapshot.radiusM} m of the lab.</p>
    {children}
  </article>;
}
