import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Avatar from '../components/Avatar';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { getDoctor } from '../services/doctorService';
import { createAppointment, getDoctorAvailability } from '../services/appointmentService';
import { getErrorMessage } from '../services/api';
import { currency, formatTime } from '../utils/format';
import useToast from '../hooks/useToast';

const localDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function BookAppointment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [doctor, setDoctor] = useState(null);
  const [date, setDate] = useState(localDate());
  const [availability, setAvailability] = useState(null);
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getDoctor(id).then((d) => active && setDoctor(d))
      .catch((e) => active && setError(getErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!doctor || !date) return;
    let active = true;
    setChecking(true); setAvailability(null); setTime('');
    getDoctorAvailability(id, date)
      .then((data) => active && setAvailability(data))
      .catch((e) => active && setError(getErrorMessage(e)))
      .finally(() => active && setChecking(false));
    return () => { active = false; };
  }, [doctor, id, date]);

  const freeSlots = useMemo(() => availability?.slots?.filter((s) => s.available) || [], [availability]);

  const submit = async (e) => {
    e.preventDefault();
    if (!time) return toast.error('Please select an available time slot.');
    setSaving(true);
    try {
      await createAppointment({ doctorId: id, date, time, reason: reason.trim() });
      toast.success('Appointment request submitted successfully.');
      navigate('/patient');
    } catch (e) {
      toast.error(getErrorMessage(e));
      // Refresh availability if another patient booked the slot meanwhile.
      getDoctorAvailability(id, date).then(setAvailability).catch(() => {});
    } finally { setSaving(false); }
  };

  if (loading) return <div className="section"><Spinner /></div>;
  if (error || !doctor) return <div className="section"><EmptyState title="Unable to load booking" message={error || 'Doctor not found.'} action={<Link className="btn btn-primary" to="/doctors">Browse doctors</Link>} /></div>;

  return <section className="section"><div className="container narrow">
    <Link to={`/doctors/${id}`} className="back-link">← Back to doctor profile</Link>
    <div className="card">
      <div className="booking-doctor"><Avatar name={doctor.user?.name} src={doctor.profileImage} size={68} /><div><h1>Book an appointment</h1><strong>{doctor.user?.name}</strong><div className="muted small">{doctor.specialization?.name} · {currency(doctor.consultationFee)}</div></div></div>
      <form onSubmit={submit}>
        <div className="field"><label htmlFor="appointment-date">Choose appointment date</label><input id="appointment-date" type="date" min={localDate()} value={date} onChange={(e) => setDate(e.target.value)} required /></div>
        <div className="field"><label>Available time slots</label>
          {checking ? <Spinner label="Checking availability…" /> : availability && !availability.isWorkingDay ? <div className="alert alert-info">This doctor does not work on {availability.day}. Please choose another date.</div> : availability && freeSlots.length === 0 ? <div className="alert alert-info">No available slots for this date. Please choose another date.</div> : <div className="slot-grid">{freeSlots.map((slot) => <button type="button" key={slot.time} className={`slot-btn${time === slot.time ? ' selected' : ''}`} onClick={() => setTime(slot.time)}>{formatTime(slot.time)}</button>)}</div>}
        </div>
        <div className="field"><label htmlFor="reason">Reason for visit (optional)</label><textarea id="reason" rows="3" maxLength="500" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Briefly describe your concern" /></div>
        <button className="btn btn-primary btn-block" disabled={saving || checking || !time}>{saving ? 'Submitting…' : 'Confirm appointment request'}</button>
        <p className="muted small mt-sm">Your appointment will be marked as Pending until confirmed by the clinic.</p>
      </form>
    </div>
  </div></section>;
}
