import { Link } from 'react-router-dom';
import { CLINIC } from '../config/clinic';

const values = [
  ['Patient first', 'Every decision starts with what is best for the person in front of us.'],
  ['Clear communication', 'Plain-language explanations, honest answers and no surprises.'],
  ['Respect & privacy', 'Your information is yours. We protect it and only share it with your care team.'],
  ['Convenience', 'Modern online tools so that getting care is as easy as the care itself.'],
];

export default function About() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>About {CLINIC.name}</h1>
          <p>{CLINIC.tagline}</p>
        </div>
      </section>
      <section className="section">
        <div className="container narrow">
          <h2>Who we are</h2>
          <p>
            {CLINIC.name} is a modern outpatient clinic that brings together general practitioners and specialists
            under one roof. We built our online appointment system so that patients can find the right doctor,
            see real availability and book a visit without waiting on hold.
          </p>
          <p>
            Our doctors manage their own schedules and appointment requests, while our administration team keeps
            the clinic running smoothly — so every visit starts on time and with the right information.
          </p>
          <h2 className="mt">Our mission</h2>
          <p>To make quality healthcare accessible, understandable and stress-free for every family we serve.</p>
        </div>
      </section>
      <section className="section section-alt">
        <div className="container">
          <div className="section-head"><h2>Our values</h2></div>
          <div className="grid grid-4">
            {values.map(([t, d]) => (
              <div className="card reason-card" key={t}><h3>{t}</h3><p className="muted">{d}</p></div>
            ))}
          </div>
          <div className="center mt"><Link to="/doctors" className="btn btn-primary">Meet our doctors</Link></div>
        </div>
      </section>
    </>
  );
}
