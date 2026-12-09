import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { getSpecializations } from '../services/doctorService';
import { getErrorMessage } from '../services/api';

export default function Services() {
  const [specs, setSpecs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getSpecializations()
      .then((s) => active && setSpecs(s))
      .catch((e) => active && setError(getErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>Our services</h1>
          <p>Choose a specialty to see the doctors who practice it.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {loading ? <Spinner /> : error ? <div className="alert alert-error">{error}</div>
            : specs.length === 0 ? <EmptyState title="No services listed yet" message="Please check back soon." />
            : (
              <div className="grid grid-3">
                {specs.map((s) => (
                  <Link key={s._id} to={`/doctors?specialization=${s._id}`} className="card service-card">
                    <div className="service-icon">⚕</div>
                    <h3>{s.name}</h3>
                    <p className="muted">{s.description || 'Expert care from our specialists.'}</p>
                    <span className="link-arrow">{s.doctorCount} {s.doctorCount === 1 ? 'doctor' : 'doctors'} →</span>
                  </Link>
                ))}
              </div>
            )}
        </div>
      </section>
    </>
  );
}
