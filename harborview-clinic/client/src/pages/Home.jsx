import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DoctorCard from '../components/DoctorCard';
import Spinner from '../components/Spinner';
import { getDoctors, getSpecializations } from '../services/doctorService';
import { getErrorMessage } from '../services/api';
import { CLINIC } from '../config/clinic';

const reasons = [
  ['🕒', 'Book in minutes', 'Pick a doctor, choose a free time slot and confirm — no phone calls or queues.'],
  ['👩‍⚕️', 'Experienced specialists', 'Qualified doctors across multiple specialties, each with a transparent profile.'],
  ['🔒', 'Your data stays private', 'Secure accounts and role-based access keep your health information protected.'],
  ['📅', 'Track every visit', 'See upcoming and past appointments and their live status in one place.'],
];

export default function Home() {
  const [doctors, setDoctors] = useState([]);
  const [specs, setSpecs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([getDoctors(), getSpecializations()])
      .then(([d, s]) => {
        if (!active) return;
        setDoctors([...d].sort((a, b) => b.experience - a.experience).slice(0, 3));
        setSpecs(s.slice(0, 6));
      })
      .catch((e) => active && setError(getErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-text">
            <span className="badge badge-light">Trusted family healthcare</span>
            <h1>Your health, <span className="accent">simplified.</span></h1>
            <p>
              {CLINIC.name} connects you with experienced doctors and lets you book, track and manage
              appointments online — whenever it suits you.
            </p>
            <div className="hero-actions">
              <Link to="/doctors" className="btn btn-primary btn-lg">Book an appointment</Link>
              <Link to="/services" className="btn btn-outline btn-lg">Explore services</Link>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <svg viewBox="0 0 200 200" role="img">
              <circle cx="100" cy="100" r="92" fill="#e8f7f0" />
              <circle cx="100" cy="100" r="68" fill="#fff" />
              <path d="M88 52h24v36h36v24h-36v36H88v-36H52V88h36z" fill="#1d6fd8" />
            </svg>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>Our medical services</h2>
            <p>Specialist care across the areas that matter most to your family.</p>
          </div>
          {loading ? <Spinner /> : error ? <div className="alert alert-error">{error}</div> : (
            <div className="grid grid-3">
              {specs.map((s) => (
                <Link key={s._id} to={`/doctors?specialization=${s._id}`} className="card service-card">
                  <div className="service-icon">⚕</div>
                  <h3>{s.name}</h3>
                  <p className="muted">{s.description}</p>
                  <span className="link-arrow">{s.doctorCount} {s.doctorCount === 1 ? 'doctor' : 'doctors'} →</span>
                </Link>
              ))}
            </div>
          )}
          <div className="center mt"><Link to="/services" className="btn btn-outline">View all services</Link></div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <h2>Featured doctors</h2>
            <p>Meet some of the specialists ready to care for you.</p>
          </div>
          {loading ? <Spinner /> : error ? null : (
            <div className="grid grid-3">{doctors.map((d) => <DoctorCard key={d._id} doctor={d} />)}</div>
          )}
          <div className="center mt"><Link to="/doctors" className="btn btn-primary">See all doctors</Link></div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>Why choose us</h2>
            <p>Healthcare that respects your time and your privacy.</p>
          </div>
          <div className="grid grid-4">
            {reasons.map(([icon, title, text]) => (
              <div key={title} className="card reason-card">
                <div className="reason-icon">{icon}</div>
                <h3>{title}</h3>
                <p className="muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-blue">
        <div className="container contact-strip">
          <div>
            <h2>Ready to see a doctor?</h2>
            <p>Create a free account and book your first appointment today.</p>
          </div>
          <div className="contact-strip-info">
            <span>📍 {CLINIC.address}</span>
            <span>📞 {CLINIC.phone}</span>
            <span>✉️ {CLINIC.email}</span>
          </div>
          <Link to="/register" className="btn btn-light btn-lg">Get started</Link>
        </div>
      </section>
    </>
  );
}
