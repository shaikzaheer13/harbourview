import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Avatar from '../components/Avatar';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import useAuth from '../hooks/useAuth';
import { getDoctor } from '../services/doctorService';
import { getErrorMessage } from '../services/api';
import { currency, formatTime } from '../utils/format';

export default function DoctorDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    getDoctor(id)
      .then((d) => active && setDoctor(d))
      .catch((e) => active && setError(e?.response?.status === 404 ? 'not-found' : getErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id]);

  if (loading) return <div className="section"><Spinner label="Loading profile…" /></div>;
  if (error === 'not-found' || (!doctor && !error)) {
    return <div className="section"><EmptyState title="Doctor not found" message="This profile may have been removed."
      action={<Link className="btn btn-primary" to="/doctors">Back to doctors</Link>} /></div>;
  }
  if (error) return <div className="section container"><div className="alert alert-error">{error}</div></div>;

  const name = doctor.user?.name;
  const canBook = !user || user.role === 'patient';
  const slots = doctor.timeSlots || [];

  return (
    <section className="section">
      <div className="container">
        <Link to="/doctors" className="back-link">← All doctors</Link>
        <div className="profile">
          <aside className="card profile-side">
            <Avatar name={name} src={doctor.profileImage} size={120} />
            <h1>{name}</h1>
            <span className="badge badge-green">{doctor.specialization?.name}</span>
            <ul className="meta stack">
              <li><strong>{doctor.experience}</strong> years of experience</li>
              <li>Consultation fee <strong>{currency(doctor.consultationFee)}</strong></li>
            </ul>
            {canBook ? (
              <Link className="btn btn-primary btn-block" to={`/doctors/${doctor._id}/book`}>Book appointment</Link>
            ) : (
              <p className="muted small center">Only patient accounts can book appointments.</p>
            )}
          </aside>
          <div className="profile-main">
            <div className="card">
              <h2>About</h2>
              <p>{doctor.description || 'No description provided yet.'}</p>
            </div>
            <div className="card">
              <h2>Qualifications</h2>
              {doctor.qualifications?.length ? (
                <ul className="check-list">{doctor.qualifications.map((q) => <li key={q}>{q}</li>)}</ul>
              ) : <p className="muted">Not listed.</p>}
            </div>
            <div className="card">
              <h2>Availability</h2>
              {doctor.availableDays?.length ? (
                <>
                  <p className="muted small">Working days</p>
                  <div className="chips">{doctor.availableDays.map((d) => <span key={d} className="chip">{d}</span>)}</div>
                  {slots.length > 0 && (
                    <p className="muted small mt-sm">Daily slots from {formatTime(slots[0])} to {formatTime(slots[slots.length - 1])}. Choose a date when booking to see free times.</p>
                  )}
                </>
              ) : <p className="muted">Availability has not been set yet.</p>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
