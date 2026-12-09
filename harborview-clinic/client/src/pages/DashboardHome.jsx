import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import api from '../services/api';
import { getAppointments, updateAppointmentStatus } from '../services/appointmentService';
import { getErrorMessage } from '../services/api';
import { formatDate, formatTime, currency, DAYS } from '../utils/format';

const DEFAULT_SLOTS = ['09:00','09:30','10:00','10:30','11:00','11:30','14:00','14:30','15:00','15:30','16:00'];
const money = (n) => currency(n);
const Status = ({ value }) => <span className={`status status-${String(value || '').toLowerCase()}`}>{value}</span>;

function PatientDashboard({ user }) {
  const toast = useToast();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('upcoming');
  const [busyId, setBusyId] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    try { setAppointments(await getAppointments({ limit: 300 })); }
    catch (e) { toast.error(getErrorMessage(e)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const today = new Date(); today.setHours(0,0,0,0);
  const upcoming = appointments.filter(a => new Date(a.appointmentDate).getTime() >= Date.UTC(today.getFullYear(),today.getMonth(),today.getDate()) && ['Pending','Confirmed'].includes(a.status));
  const past = appointments.filter(a => !upcoming.includes(a));
  const shown = filter === 'upcoming' ? upcoming : past;
  const cancel = async (id) => {
    if (!window.confirm('Cancel this appointment?')) return;
    setBusyId(id); try { await updateAppointmentStatus(id,'Cancelled'); toast.success('Appointment cancelled'); await load(); }
    catch(e) { toast.error(getErrorMessage(e)); } finally { setBusyId(''); }
  };
  return <div className="patient-dashboard">
    <div className="dashboard-heading"><div><p className="eyebrow">PATIENT PORTAL</p><h1>Welcome, {user.name}</h1><p className="muted">Manage appointments and find the right care.</p></div><Link to="/doctors" className="btn btn-primary">＋ Find a doctor</Link></div>
    <div className="grid grid-3 dashboard-stats"><div className="card stat-card"><span className="muted">Total appointments</span><strong>{appointments.length}</strong></div><div className="card stat-card"><span className="muted">Upcoming</span><strong>{upcoming.length}</strong></div><div className="card stat-card"><span className="muted">Past / cancelled</span><strong>{past.length}</strong></div></div>
    <div className="card appointments-card"><div className="appointments-head"><div><h2>My appointments</h2><p className="muted small">Track requests and appointment status.</p></div><div className="tabs"><button className={filter==='upcoming'?'active':''} onClick={()=>setFilter('upcoming')}>Upcoming ({upcoming.length})</button><button className={filter==='past'?'active':''} onClick={()=>setFilter('past')}>Past ({past.length})</button></div></div>
      {loading?<Spinner label="Loading appointments…"/>:shown.length===0?<EmptyState title="No appointments here" message="Browse doctors to book an appointment." action={<Link to="/doctors" className="btn btn-primary">Browse doctors</Link>}/>:<div className="appointment-list">{shown.map(a=><article className="appointment-item" key={a._id}><div className="appointment-date"><strong>{new Date(a.appointmentDate).toLocaleDateString('en-US',{day:'2-digit',timeZone:'UTC'})}</strong><span>{new Date(a.appointmentDate).toLocaleDateString('en-US',{month:'short',timeZone:'UTC'})}</span></div><div className="appointment-info"><strong>{a.doctor?.user?.name||'Doctor'}</strong><span>{a.doctor?.specialization?.name||'Consultation'} · {formatDate(a.appointmentDate)} at {formatTime(a.appointmentTime)}</span>{a.reason&&<small className="muted">Reason: {a.reason}</small>}</div><div className="appointment-actions"><Status value={a.status}/><small className="muted">{money(a.doctor?.consultationFee)}</small>{['Pending','Confirmed'].includes(a.status)&&<button className="link-btn cancel-link" disabled={busyId===a._id} onClick={()=>cancel(a._id)}>{busyId===a._id?'Cancelling…':'Cancel'}</button>}</div></article>)}</div>}</div>
    <div className="card profile-summary"><h2>My profile</h2><div className="profile-summary-grid"><div><span className="muted small">Full name</span><strong>{user.name}</strong></div><div><span className="muted small">Email</span><strong>{user.email}</strong></div><div><span className="muted small">Phone</span><strong>{user.phone||'Not provided'}</strong></div></div></div>
  </div>;
}

function DoctorDashboard({ user }) {
  const toast=useToast(); const [appointments,setAppointments]=useState([]); const [patients,setPatients]=useState([]); const [profile,setProfile]=useState(null); const [days,setDays]=useState([]); const [slots,setSlots]=useState([]); const [loading,setLoading]=useState(true); const [busy,setBusy]=useState('');
  const load=useCallback(async()=>{setLoading(true);try{const [a,p,d,v]=await Promise.all([getAppointments({limit:300}),api.get('/patients/my'),api.get('/doctors/me'),api.get('/availability/me')]);setAppointments(a);setPatients(p.data.data.patients||[]);setProfile(d.data.data.doctor);setDays(v.data.data.availableDays||[]);setSlots(v.data.data.timeSlots||[]);}catch(e){toast.error(getErrorMessage(e));}finally{setLoading(false);}},[]);
  useEffect(()=>{load();},[load]);
  const changeStatus=async(id,status)=>{setBusy(id);try{await updateAppointmentStatus(id,status);toast.success(`Appointment ${status.toLowerCase()}`);await load();}catch(e){toast.error(getErrorMessage(e));}finally{setBusy('');}};
  const saveAvailability=async()=>{setBusy('availability');try{await api.put('/availability/me',{availableDays:days,timeSlots:slots});toast.success('Availability saved');}catch(e){toast.error(getErrorMessage(e));}finally{setBusy('');}};
  const toggle=(arr,set,v)=>set(arr.includes(v)?arr.filter(x=>x!==v):[...arr,v]);
  const pending=appointments.filter(a=>a.status==='Pending').length;
  if(loading)return <Spinner fullPage label="Loading doctor dashboard…"/>;
  return <div><div className="dashboard-heading"><div><p className="eyebrow">DOCTOR PORTAL</p><h1>Welcome, {user.name}</h1><p className="muted">Your schedule, patients and availability.</p></div></div>
    <div className="grid grid-3 dashboard-stats"><div className="card stat-card"><span className="muted">Total appointments</span><strong>{appointments.length}</strong></div><div className="card stat-card"><span className="muted">Pending requests</span><strong>{pending}</strong></div><div className="card stat-card"><span className="muted">My patients</span><strong>{patients.length}</strong></div></div>
    <section className="card phase4-section"><h2>Appointment requests</h2>{appointments.length===0?<EmptyState title="No appointments yet" message="New patient bookings will appear here."/>:<div className="table-wrap"><table className="data-table"><thead><tr><th>Patient</th><th>Date & time</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead><tbody>{appointments.map(a=><tr key={a._id}><td><strong>{a.patient?.name||'Patient'}</strong><small>{a.patient?.email}</small></td><td>{formatDate(a.appointmentDate)}<small>{formatTime(a.appointmentTime)}</small></td><td>{a.reason||'—'}</td><td><Status value={a.status}/></td><td className="action-cell">{a.status==='Pending'&&<><button className="btn btn-sm btn-primary" disabled={busy===a._id} onClick={()=>changeStatus(a._id,'Confirmed')}>Confirm</button> <button className="btn btn-sm btn-outline" disabled={busy===a._id} onClick={()=>changeStatus(a._id,'Cancelled')}>Reject</button></>}{a.status==='Confirmed'&&<><button className="btn btn-sm btn-primary" disabled={busy===a._id} onClick={()=>changeStatus(a._id,'Completed')}>Complete</button> <button className="btn btn-sm btn-outline" disabled={busy===a._id} onClick={()=>changeStatus(a._id,'Cancelled')}>Cancel</button></>}{['Completed','Cancelled'].includes(a.status)&&'—'}</td></tr>)}</tbody></table></div>}</section>
    <section className="card phase4-section"><h2>My patients</h2>{patients.length===0?<p className="muted">Patients who book with you will appear here.</p>:<div className="patient-chip-list">{patients.map(p=><div className="patient-chip" key={p._id}><strong>{p.name}</strong><span>{p.email}</span><span>{p.phone||'No phone'}</span></div>)}</div>}</section>
    <section className="card phase4-section"><h2>Manage availability</h2><p className="muted small">Select the weekdays and appointment times patients can book.</p><h3>Working days</h3><div className="choice-list">{DAYS.map(d=><label key={d} className="choice"><input type="checkbox" checked={days.includes(d)} onChange={()=>toggle(days,setDays,d)}/>{d.slice(0,3)}</label>)}</div><h3 className="mt-sm">Time slots</h3><div className="choice-list">{DEFAULT_SLOTS.map(s=><label key={s} className="choice"><input type="checkbox" checked={slots.includes(s)} onChange={()=>toggle(slots,setSlots,s)}/>{formatTime(s)}</label>)}</div><button className="btn btn-primary mt-sm" onClick={saveAvailability} disabled={busy==='availability'}>{busy==='availability'?'Saving…':'Save availability'}</button></section>
    {profile&&<section className="card phase4-section"><h2>Professional profile</h2><p><strong>{profile.user?.name||user.name}</strong> · {profile.specialization?.name||'Specialist'}</p><p className="muted">{profile.experience||0} years experience · Consultation fee {money(profile.consultationFee)}</p><p className="muted">{profile.description||'Add a profile description through the clinic administrator.'}</p></section>}
  </div>;
}

function AdminDashboard({user}){
 const toast=useToast();const [stats,setStats]=useState(null);const [appointments,setAppointments]=useState([]);const [doctors,setDoctors]=useState([]);const [patients,setPatients]=useState([]);const [tab,setTab]=useState('appointments');const [loading,setLoading]=useState(true);const [busy,setBusy]=useState('');
 const load=useCallback(async()=>{setLoading(true);try{const [s,a,d,p]=await Promise.all([api.get('/admin/stats'),getAppointments({limit:300}),api.get('/doctors/admin/all'),api.get('/patients')]);setStats(s.data.data);setAppointments(a);setDoctors(d.data.data.doctors||[]);setPatients(p.data.data.patients||[]);}catch(e){toast.error(getErrorMessage(e));}finally{setLoading(false);}},[]);
 useEffect(()=>{load();},[load]);
 const setStatus=async(id,status)=>{setBusy(id);try{await updateAppointmentStatus(id,status);toast.success('Appointment updated');await load();}catch(e){toast.error(getErrorMessage(e));}finally{setBusy('');}};
 const toggleDoctor=async(d)=>{setBusy(d._id);try{await api.patch(`/doctors/${d._id}/status`,{isActive:!d.isActive});toast.success(d.isActive?'Doctor deactivated':'Doctor activated');await load();}catch(e){toast.error(getErrorMessage(e));}finally{setBusy('');}};
 if(loading)return <Spinner fullPage label="Loading admin dashboard…"/>;
 return <div><div className="dashboard-heading"><div><p className="eyebrow">ADMINISTRATION</p><h1>Welcome, {user.name}</h1><p className="muted">Clinic operations at a glance.</p></div><button className="btn btn-outline" onClick={load}>↻ Refresh data</button></div>
  <div className="grid grid-3 dashboard-stats"><div className="card stat-card"><span className="muted">Total patients</span><strong>{stats?.totalPatients??patients.length}</strong></div><div className="card stat-card"><span className="muted">Active doctors</span><strong>{stats?.activeDoctors??doctors.filter(d=>d.isActive).length}</strong></div><div className="card stat-card"><span className="muted">Total appointments</span><strong>{stats?.totalAppointments??appointments.length}</strong></div><div className="card stat-card"><span className="muted">Pending requests</span><strong>{stats?.pendingAppointments??0}</strong></div><div className="card stat-card"><span className="muted">Appointments today</span><strong>{stats?.appointmentsToday??0}</strong></div><div className="card stat-card"><span className="muted">Doctors in system</span><strong>{doctors.length}</strong></div></div>
  <section className="card phase4-section"><div className="appointments-head"><div><h2>Clinic management</h2><p className="muted small">Review appointments, patients and doctor accounts.</p></div><div className="tabs"><button className={tab==='appointments'?'active':''} onClick={()=>setTab('appointments')}>Appointments</button><button className={tab==='doctors'?'active':''} onClick={()=>setTab('doctors')}>Doctors</button><button className={tab==='patients'?'active':''} onClick={()=>setTab('patients')}>Patients</button></div></div>
   {tab==='appointments'&&<div className="table-wrap"><table className="data-table"><thead><tr><th>Patient</th><th>Doctor</th><th>Date & time</th><th>Status</th><th>Admin action</th></tr></thead><tbody>{appointments.map(a=><tr key={a._id}><td>{a.patient?.name||'—'}<small>{a.patient?.email}</small></td><td>{a.doctor?.user?.name||'—'}<small>{a.doctor?.specialization?.name||''}</small></td><td>{formatDate(a.appointmentDate)}<small>{formatTime(a.appointmentTime)}</small></td><td><Status value={a.status}/></td><td><select aria-label="Change appointment status" value={a.status} disabled={busy===a._id} onChange={e=>setStatus(a._id,e.target.value)}>{['Pending','Confirmed','Completed','Cancelled'].map(s=><option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table></div>}
   {tab==='doctors'&&<div className="table-wrap"><table className="data-table"><thead><tr><th>Doctor</th><th>Specialization</th><th>Experience</th><th>Fee</th><th>Account</th><th>Action</th></tr></thead><tbody>{doctors.map(d=><tr key={d._id}><td><strong>{d.user?.name||'—'}</strong><small>{d.user?.email}</small></td><td>{d.specialization?.name||'—'}</td><td>{d.experience||0} years</td><td>{money(d.consultationFee)}</td><td><Status value={d.isActive?'Active':'Inactive'}/></td><td><button className="btn btn-sm btn-outline" disabled={busy===d._id} onClick={()=>toggleDoctor(d)}>{d.isActive?'Deactivate':'Activate'}</button></td></tr>)}</tbody></table></div>}
   {tab==='patients'&&<div className="table-wrap"><table className="data-table"><thead><tr><th>Patient</th><th>Email</th><th>Phone</th><th>Appointments</th><th>Joined</th></tr></thead><tbody>{patients.map(p=><tr key={p._id}><td><strong>{p.name}</strong></td><td>{p.email}</td><td>{p.phone||'—'}</td><td>{p.appointmentCount||0}</td><td>{p.createdAt?formatDate(p.createdAt):'—'}</td></tr>)}</tbody></table></div>}
  </section>
  <section className="card phase4-section"><h2>Appointment status summary</h2><div className="status-summary">{Object.entries(stats?.statusCounts||{}).map(([k,v])=><div key={k}><Status value={k}/><strong>{v}</strong></div>)}</div></section>
 </div>;
}

export default function DashboardHome(){const {user}=useAuth();if(user.role==='patient')return <PatientDashboard user={user}/>;if(user.role==='doctor')return <DoctorDashboard user={user}/>;if(user.role==='admin')return <AdminDashboard user={user}/>;return <p>Unsupported account role.</p>;}
