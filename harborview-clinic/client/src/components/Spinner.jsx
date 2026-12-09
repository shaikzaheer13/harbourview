export default function Spinner({ fullPage = false, label = 'Loading…' }) {
  return (
    <div className={`spinner-wrap${fullPage ? ' full' : ''}`} role="status">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}
