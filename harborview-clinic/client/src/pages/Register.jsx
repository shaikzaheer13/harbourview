import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import { getErrorMessage, getFieldErrors } from '../services/api';
import { homePathFor } from '../utils/roles';

const EMAIL_RE = /^\S+@\S+\.\S+$/;
const PHONE_RE = /^[0-9+\-\s()]{7,20}$/;

export default function Register() {
  const { user, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  if (user) return <Navigate to={from || homePathFor(user.role)} replace />;

  const onChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const validate = () => {
    const er = {};
    if (form.name.trim().length < 2) er.name = 'Name must be at least 2 characters';
    if (!EMAIL_RE.test(form.email.trim())) er.email = 'Enter a valid email address';
    if (form.phone && !PHONE_RE.test(form.phone.trim())) er.phone = 'Enter a valid phone number';
    if (form.password.length < 8) er.password = 'Password must be at least 8 characters';
    else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) er.password = 'Use at least one letter and one number';
    if (form.confirm !== form.password) er.confirm = 'Passwords do not match';
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      const u = await register({
        name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(),
        address: form.address.trim(), password: form.password,
      });
      toast.success('Account created. Welcome to Harborview Clinic!');
      navigate(from || homePathFor(u.role), { replace: true });
    } catch (err) {
      setErrors((er) => ({ ...er, ...getFieldErrors(err) }));
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const field = (name, label, props = {}) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} value={form[name]} onChange={onChange} className={errors[name] ? 'invalid' : ''} {...props} />
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </div>
  );

  return (
    <section className="auth-wrap">
      <form className="card auth-card wide" onSubmit={onSubmit} noValidate>
        <h1>Create your account</h1>
        <p className="muted">{from ? 'Register to continue with your booking.' : 'Patient registration — it only takes a minute.'}</p>
        {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}

        {field('name', 'Full name', { autoComplete: 'name' })}
        <div className="field-row">
          {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
          {field('phone', 'Phone (optional)', { type: 'tel', autoComplete: 'tel' })}
        </div>
        {field('address', 'Address (optional)', { autoComplete: 'street-address' })}
        <div className="field-row">
          {field('password', 'Password', { type: 'password', autoComplete: 'new-password' })}
          {field('confirm', 'Confirm password', { type: 'password', autoComplete: 'new-password' })}
        </div>
        <p className="muted small">Use 8+ characters with at least one letter and one number.</p>

        <button className="btn btn-primary btn-block" disabled={submitting}>{submitting ? 'Creating account…' : 'Create account'}</button>
        <p className="center small">Already registered? <Link to="/login" state={location.state}>Log in</Link></p>
      </form>
    </section>
  );
}
