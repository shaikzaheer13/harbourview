export const homePathFor = (role) => ({ patient: '/patient', doctor: '/doctor', admin: '/admin' }[role] || '/');
