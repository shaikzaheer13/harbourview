import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import DoctorCard from '../components/DoctorCard';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import useDebounce from '../hooks/useDebounce';
import { getDoctors, getSpecializations } from '../services/doctorService';
import { getErrorMessage } from '../services/api';

export default function Doctors() {
  const [params, setParams] = useSearchParams();
  const specialization = params.get('specialization') || '';
  const [q, setQ] = useState(params.get('q') || '');
  const debouncedQ = useDebounce(q, 350);

  const [specs, setSpecs] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => { getSpecializations().then(setSpecs).catch(() => {}); }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getDoctors({ q: debouncedQ.trim() || undefined, specialization: specialization || undefined })
      .then((d) => active && setDoctors(d))
      .catch((e) => active && setError(getErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [debouncedQ, specialization, reload]);

  const onSpecChange = (e) => {
    const next = new URLSearchParams(params);
    if (e.target.value) next.set('specialization', e.target.value); else next.delete('specialization');
    setParams(next, { replace: true });
  };
  const clearFilters = () => { setQ(''); setParams({}, { replace: true }); };

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>Our doctors</h1>
          <p>Search by name or specialization, then book a time that suits you.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <div className="filter-bar">
            <input type="search" placeholder="Search doctors or specializations…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search doctors" />
            <select value={specialization} onChange={onSpecChange} aria-label="Filter by specialization">
              <option value="">All specializations</option>
              {specs.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
            </select>
          </div>

          {loading ? <Spinner label="Finding doctors…" />
            : error ? (
              <div className="alert alert-error">{error} <button className="link-btn" onClick={() => setReload((n) => n + 1)}>Try again</button></div>
            ) : doctors.length === 0 ? (
              <EmptyState title="No doctors found" message="Try a different name or clear the filters."
                action={<button className="btn btn-outline" onClick={clearFilters}>Clear filters</button>} />
            ) : (
              <>
                <p className="muted small">{doctors.length} {doctors.length === 1 ? 'doctor' : 'doctors'} found</p>
                <div className="grid grid-3">{doctors.map((d) => <DoctorCard key={d._id} doctor={d} />)}</div>
              </>
            )}
        </div>
      </section>
    </>
  );
}
