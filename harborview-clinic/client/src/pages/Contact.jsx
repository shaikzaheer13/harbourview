import { CLINIC } from '../config/clinic';

export default function Contact() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>Contact us</h1>
          <p>We are happy to help with questions about visits and appointments.</p>
        </div>
      </section>
      <section className="section">
        <div className="container grid grid-3">
          <div className="card reason-card"><div className="reason-icon">📍</div><h3>Visit us</h3><p className="muted">{CLINIC.address}</p></div>
          <div className="card reason-card"><div className="reason-icon">📞</div><h3>Call us</h3><p><a href={`tel:${CLINIC.phone.replace(/[^+\d]/g, '')}`}>{CLINIC.phone}</a></p></div>
          <div className="card reason-card"><div className="reason-icon">✉️</div><h3>Email us</h3><p><a href={`mailto:${CLINIC.email}`}>{CLINIC.email}</a></p></div>
        </div>
        <div className="container narrow mt">
          <div className="card">
            <h2>Opening hours</h2>
            <table className="table table-plain">
              <tbody>{CLINIC.hours.map(([d, h]) => <tr key={d}><td>{d}</td><td className="right">{h}</td></tr>)}</tbody>
            </table>
            <div className="alert alert-warn mt-sm">{CLINIC.emergency}</div>
          </div>
        </div>
      </section>
    </>
  );
}
