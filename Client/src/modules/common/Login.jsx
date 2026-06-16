import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getApiError } from '../../services/api';
import { useToast } from './Toast';

const homeByRole = {
  admin: '/admin',
  owner: '/owner',
  user: '/renter',
};

export default function Login() {
  const { login } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      const session = await login(form);
      pushToast('Welcome back', 'success');
      navigate(location.state?.from || homeByRole[session.user.role] || '/', { replace: true });
    } catch (error) {
      pushToast(getApiError(error, 'Login failed'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <form className="auth-panel" onSubmit={handleSubmit}>
        <span className="eyebrow">Welcome back</span>
        <h1>Login to HouseHunt</h1>

        <label>
          Email
          <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
        </label>

        <label>
          Password
          <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
        </label>

        <button type="submit" className="button primary full" disabled={submitting}>
          <LogIn size={17} />
          {submitting ? 'Signing in' : 'Login'}
        </button>

        <div className="auth-links">
          <Link to="/forgot-password">Forgot password?</Link>
          <Link to="/register">Create account</Link>
        </div>
      </form>
    </section>
  );
}
