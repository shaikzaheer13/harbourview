import { Link } from 'react-router-dom';
import Avatar from './Avatar';
import { currency } from '../utils/format';

export default function DoctorCard({ doctor }) {
  const name = doctor.user?.name || 'Doctor';
  return (
    <article className="card doctor-card">
      <Avatar name={name} src={doctor.profileImage} size={84} />
      <h3>{name}</h3>
      <span className="badge badge-green">{doctor.specialization?.name}</span>
      <p className="muted small">{doctor.qualifications?.join(', ')}</p>
      <ul className="meta">
        <li><strong>{doctor.experience}</strong> yrs experience</li>
        <li>Fee <strong>{currency(doctor.consultationFee)}</strong></li>
      </ul>
      <div className="card-actions">
        <Link className="btn btn-outline btn-sm" to={`/doctors/${doctor._id}`}>View profile</Link>
        <Link className="btn btn-primary btn-sm" to={`/doctors/${doctor._id}/book`}>Book appointment</Link>
      </div>
    </article>
  );
}
