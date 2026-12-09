// Sidebar links per role.
export const dashboardNav = {
  patient: [
    { to: '/patient', label: 'My dashboard', end: true },
    { to: '/doctors', label: 'Find a doctor' },
  ],
  doctor: [{ to: '/doctor', label: 'Doctor dashboard', end: true }],
  admin: [{ to: '/admin', label: 'Admin dashboard', end: true }],
};
