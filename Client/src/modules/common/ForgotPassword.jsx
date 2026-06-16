import { useState } from 'react';
import { MailCheck } from 'lucide-react';
import { useToast } from './Toast';

export default function ForgotPassword() {
  const { pushToast } = useToast();
  const [email, setEmail] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    pushToast(`Password support request noted for ${email}`, 'info');
    setEmail('');
  };

  return (
    <section className="auth-page">
      <form className="auth-panel" onSubmit={handleSubmit}>
        <span className="eyebrow">Account access</span>
        <h1>Reset password</h1>
        <label>
          Email
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <button type="submit" className="button primary full">
          <MailCheck size={17} />
          Submit
        </button>
      </form>
    </section>
  );
}
