import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getApiError } from '../../services/api';
import { useToast } from './Toast';

const homeByRole = {
  admin: '/admin',
  owner: '/owner',
  user: '/renter',
};

export default function Register() {
  const { register } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'user',
    adminSecret: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      const session = await register(form);
      pushToast('Account created', 'success');
      navigate(homeByRole[session.user.role] || '/renter', { replace: true });
    } catch (error) {
      pushToast(getApiError(error, 'Registration failed'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <form className="auth-panel wide" onSubmit={handleSubmit}>
        <span className="eyebrow">Join HouseHunt</span>
        <h1>Create your account</h1>

        <div className="form-grid two">
          <label>
            Full name
            <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required minLength={2} />
          </label>
          <label>
            Phone
            <input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
          </label>
          <label>
            Email
            <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
          </label>
          <label>
            Password
            <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required minLength={6} />
          </label>
        </div>

        <div className="segmented">
          <button type="button" className={form.role === 'user' ? 'active' : ''} onClick={() => setForm({ ...form, role: 'user' })}>Renter</button>
          <button type="button" className={form.role === 'owner' ? 'active' : ''} onClick={() => setForm({ ...form, role: 'owner' })}>Owner</button>
          <button type="button" className={form.role === 'admin' ? 'active' : ''} onClick={() => setForm({ ...form, role: 'admin' })}>Admin</button>
        </div>

        {form.role === 'admin' && (
          <label style={{ display: 'block', margin: '0 0 16px' }}>
            Admin Security Passcode
            <input
              type="password"
              value={form.adminSecret}
              onChange={(event) => setForm({ ...form, adminSecret: event.target.value })}
              placeholder="Enter passcode to verify admin role"
              required
            />
          </label>
        )}

        <button type="submit" className="button primary full" disabled={submitting}>
          <UserPlus size={17} />
          {submitting ? 'Creating account' : 'Register'}
        </button>
      </form>
    </section>
  );
}
