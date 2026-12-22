import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getFriendlyErrorMessage } from '../firebase';

export function Auth() {
  const { user, loginWithGoogle, login, signup } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/';

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={from} replace />;
  }

  const handleGoogle = async () => {
    setSubmitting(true);
    try {
      await loginWithGoogle();
      showToast('Signed in successfully.', 'success');
      navigate(from, { replace: true });
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Google sign-in failed.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await login(email, password);
        showToast('Welcome back to Vara.', 'success');
      } else {
        await signup(name, email, password, phone);
        showToast('Account created successfully.', 'success');
      }
      navigate(from, { replace: true });
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Authentication failed.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F7F5F0] flex items-center justify-center px-4 py-12 pb-28">
      <div className="w-full max-w-md vara-surface shadow-[6px_6px_0px_#0D0D0D] rounded-xl p-7 sm:p-8">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#C8FF00] border-[1.5px] border-[#0D0D0D] text-[#0D0D0D] text-xs font-extrabold rounded-md mb-3">
          <ShieldCheck className="w-3.5 h-3.5 stroke-[2.4]" />
          <span>Vara Account</span>
        </div>
        <h1 className="text-2xl font-extrabold text-[#0D0D0D] tracking-tight">
          {mode === 'signin' ? 'Sign in to continue' : 'Create your account'}
        </h1>
        <p className="mt-1.5 text-sm text-[#525252]">
          Place orders, book services, or manage verified seller listings.
        </p>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={submitting}
          className="vara-btn-accent mt-6 w-full h-11 px-4 flex items-center justify-center gap-3 text-sm font-extrabold rounded-lg disabled:opacity-60 cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#0D0D0D"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#0D0D0D"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#0D0D0D"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#0D0D0D"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="my-6 flex items-center gap-3">
          <div className="flex-1 h-px bg-[#0D0D0D]/20" />
          <span className="text-xs font-semibold text-[#525252]">or with email</span>
          <div className="flex-1 h-px bg-[#0D0D0D]/20" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label htmlFor="auth-name" className="block text-sm font-bold text-[#0D0D0D] mb-1">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Chidi Okafor"
                  className="w-full h-10 px-3 text-sm font-medium bg-white border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none focus:shadow-[2px_2px_0px_#0D0D0D]"
                />
              </div>
              <div>
                <label htmlFor="auth-phone" className="block text-sm font-bold text-[#0D0D0D] mb-1">
                  Phone Number
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0803 123 4567"
                  className="w-full h-10 px-3 text-sm font-medium bg-white border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none focus:shadow-[2px_2px_0px_#0D0D0D]"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-bold text-[#0D0D0D] mb-1">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-10 px-3 text-sm font-medium bg-white border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none focus:shadow-[2px_2px_0px_#0D0D0D]"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-sm font-bold text-[#0D0D0D] mb-1">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full h-10 px-3 text-sm font-medium bg-white border-[1.5px] border-[#0D0D0D] rounded-lg focus:outline-none focus:shadow-[2px_2px_0px_#0D0D0D]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="vara-btn-ink w-full h-11 text-sm font-extrabold rounded-lg disabled:opacity-60 cursor-pointer"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'signin'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs font-medium text-[#525252]">
          {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
            className="font-extrabold text-[#0D0D0D] underline decoration-[2px] decoration-[#C8FF00] underline-offset-2 cursor-pointer"
          >
            {mode === 'signin' ? 'Sign up' : 'Sign in'}
          </button>
        </p>
      </div>
    </main>
  );
}
