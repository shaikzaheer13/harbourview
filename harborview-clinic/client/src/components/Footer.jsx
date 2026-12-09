import { Link } from 'react-router-dom';
import { CLINIC } from '../config/clinic';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <div className="brand brand-light"><span className="brand-mark">+</span> {CLINIC.name}</div>
          <p>{CLINIC.tagline}</p>
        </div>
        <div>
          <h4>Quick links</h4>
          <Link to="/">Home</Link>
          <Link to="/about">About Us</Link>
          <Link to="/doctors">Our Doctors</Link>
          <Link to="/services">Services</Link>
          <Link to="/contact">Contact Us</Link>
        </div>
        <div>
          <h4>Patients</h4>
          <Link to="/login">Log in</Link>
          <Link to="/register">Create an account</Link>
          <Link to="/doctors">Book an appointment</Link>
        </div>
        <div>
          <h4>Contact</h4>
          <span>{CLINIC.address}</span>
          <a href={`tel:${CLINIC.phone.replace(/[^+\d]/g, '')}`}>{CLINIC.phone}</a>
          <a href={`mailto:${CLINIC.email}`}>{CLINIC.email}</a>
        </div>
      </div>
      <div className="footer-bottom">© {new Date().getFullYear()} {CLINIC.name}. Demo project — not a real medical provider.</div>
    </footer>
  );
}
