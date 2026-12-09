require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Specialization = require('../models/Specialization');
const Appointment = require('../models/Appointment');
const { toUtcDate, dayName, addDays, todayStr } = require('./dates');

const slots = (start, end, stepMin = 30) => {
  const out = [];
  for (let m = start * 60; m < end * 60; m += stepMin) {
    out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  }
  return out;
};

const DEMO = {
  admin: { name: 'Clinic Admin', email: 'admin@harborview.test', password: 'Admin@12345', phone: '555-0100', address: '1 Harbor Street' },
  doctorPassword: 'Doctor@12345',
  patientPassword: 'Patient@12345',
};

const specs = [
  ['Cardiology', 'Heart and cardiovascular care'],
  ['General Medicine', 'Primary care and routine check-ups'],
  ['Pediatrics', 'Healthcare for infants, children and teens'],
  ['Orthopedics', 'Bones, joints and sports injuries'],
  ['Dermatology', 'Skin, hair and nail conditions'],
  ['Neurology', 'Brain, spine and nervous system'],
  ['Gynecology', "Women's reproductive health"],
];

const doctors = [
  { name: 'Dr. Sarah Mitchell', email: 'sarah.mitchell@harborview.test', spec: 'Cardiology', q: ['MD', 'DM (Cardiology)', 'FACC'], exp: 14, fee: 150,
    desc: 'Senior cardiologist focused on preventive cardiology, hypertension and heart failure management.',
    days: ['Monday', 'Wednesday', 'Friday'], slots: slots(9, 13) },
  { name: 'Dr. James Carter', email: 'james.carter@harborview.test', spec: 'General Medicine', q: ['MBBS', 'MD (Internal Medicine)'], exp: 10, fee: 80,
    desc: 'Family physician providing comprehensive adult care, chronic disease management and health screenings.',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], slots: slots(9, 17, 30) },
  { name: 'Dr. Priya Sharma', email: 'priya.sharma@harborview.test', spec: 'Pediatrics', q: ['MBBS', 'MD (Pediatrics)'], exp: 8, fee: 90,
    desc: 'Caring pediatrician experienced in newborn care, vaccinations and childhood development.',
    days: ['Tuesday', 'Thursday', 'Saturday'], slots: slots(10, 15) },
  { name: 'Dr. Michael Chen', email: 'michael.chen@harborview.test', spec: 'Orthopedics', q: ['MBBS', 'MS (Orthopedics)', 'Fellowship in Sports Medicine'], exp: 12, fee: 130,
    desc: 'Orthopedic surgeon specializing in joint replacement, fractures and sports injuries.',
    days: ['Monday', 'Thursday', 'Friday'], slots: slots(11, 16) },
  { name: 'Dr. Emily Rodriguez', email: 'emily.rodriguez@harborview.test', spec: 'Dermatology', q: ['MBBS', 'MD (Dermatology)'], exp: 7, fee: 100,
    desc: 'Dermatologist treating acne, eczema, hair loss and performing skin cancer screenings.',
    days: ['Wednesday', 'Friday', 'Saturday'], slots: slots(9, 14) },
  { name: 'Dr. David Okafor', email: 'david.okafor@harborview.test', spec: 'Neurology', q: ['MBBS', 'DM (Neurology)'], exp: 11, fee: 140,
    desc: 'Neurologist with expertise in migraine, epilepsy, stroke recovery and movement disorders.',
    days: ['Tuesday', 'Wednesday', 'Thursday'], slots: slots(10, 16) },
];

const patients = [
  { name: 'Alex Johnson', email: 'alex.johnson@example.test', phone: '555-0111', address: '12 Maple Avenue' },
  { name: 'Maria Garcia', email: 'maria.garcia@example.test', phone: '555-0112', address: '48 Oak Lane' },
  { name: 'Liam Walker', email: 'liam.walker@example.test', phone: '555-0113', address: '7 Pine Road' },
];

// nearest date in a direction (+1 future / -1 past) that falls on one of the doctor's working days
const nearestWorkingDate = (days, direction) => {
  let d = addDays(todayStr(), direction);
  for (let i = 0; i < 14; i++, d = addDays(d, direction)) if (days.includes(dayName(d))) return d;
  return null;
};

(async () => {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set in server/.env');
  if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
    throw new Error('Refusing to wipe data in production. Re-run with --force if you really mean it.');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Seeding database "${mongoose.connection.name}" (existing clinic data will be replaced)...`);

  await Promise.all([Appointment.deleteMany(), Doctor.deleteMany(), User.deleteMany(), Specialization.deleteMany()]);
  await Promise.all([User.init(), Doctor.init(), Specialization.init(), Appointment.init()]);

  await User.create({ ...DEMO.admin, role: 'admin' });

  const specDocs = {};
  for (const [name, description] of specs) specDocs[name] = await Specialization.create({ name, description });

  const doctorDocs = [];
  for (const d of doctors) {
    const user = await User.create({ name: d.name, email: d.email, password: DEMO.doctorPassword, phone: '555-02' + String(doctorDocs.length + 10), role: 'doctor' });
    doctorDocs.push(await Doctor.create({
      user: user._id, specialization: specDocs[d.spec]._id, qualifications: d.q, experience: d.exp,
      description: d.desc, consultationFee: d.fee, availableDays: d.days, timeSlots: d.slots,
    }));
  }

  const patientDocs = [];
  for (const p of patients) patientDocs.push(await User.create({ ...p, password: DEMO.patientPassword, role: 'patient' }));

  // A few sample appointments so dashboards show real data on first run
  const sample = [
    { p: 0, d: 0, dir: 1, i: 1, status: 'Pending', reason: 'Chest discomfort during exercise' },
    { p: 1, d: 0, dir: 1, i: 3, status: 'Confirmed', reason: 'Follow-up on blood pressure medication' },
    { p: 0, d: 2, dir: 1, i: 2, status: 'Confirmed', reason: 'Child vaccination schedule' },
    { p: 2, d: 1, dir: 1, i: 4, status: 'Pending', reason: 'Seasonal flu symptoms' },
    { p: 2, d: 1, dir: -1, i: 2, status: 'Completed', reason: 'Annual health check-up' },
    { p: 1, d: 4, dir: -1, i: 1, status: 'Cancelled', reason: 'Skin rash on forearm' },
  ];
  for (const s of sample) {
    const doc = doctorDocs[s.d];
    const date = nearestWorkingDate(doc.availableDays, s.dir);
    if (!date) continue;
    await Appointment.create({
      patient: patientDocs[s.p]._id, doctor: doc._id, appointmentDate: toUtcDate(date),
      appointmentTime: doc.timeSlots[s.i], reason: s.reason, status: s.status,
    });
  }

  console.log('\n✅ Seed complete. Demo logins (local testing only):');
  console.log(`   Admin   : ${DEMO.admin.email} / ${DEMO.admin.password}`);
  console.log(`   Doctors : ${doctors[0].email} (and 5 more) / ${DEMO.doctorPassword}`);
  console.log(`   Patients: ${patients[0].email} (and 2 more) / ${DEMO.patientPassword}\n`);
  await mongoose.disconnect();
})().catch(async (err) => {
  console.error('❌ Seed failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
