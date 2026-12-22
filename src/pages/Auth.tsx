import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AtSign, ShieldCheck } from 'lucide-react';
import { VerifyEmailScreen } from '../components/VerifyEmailScreen';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getFriendlyErrorMessage } from '../firebase';

export function Auth() {
  const { user, isEmailVerified, loginWithGoogle, loginWithIdentifier, signupWithUsername } =
    useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/';

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [username, setUsername] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Logged in but unverified -> show Verify Your Email screen immediately
  if (user && !isEmailVerified) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#F7F5F0] pb-24">
        <VerifyEmailScreen onVerified={() => navigate(from, { replace: true })} />
      </main>
    );
  }

  if (user && isEmailVerified) {
    return <Navigate to={from} replace />;
  }

  const handleGoogle = async () => {
    setSubmitting(true);
    try {
      await loginWithGoogle();
      showToast('Signed in with Google.', 'success');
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
        await loginWithIdentifier(identifier, password);
        showToast('Signed in successfully.', 'success');
        navigate(from, { replace: true });
      } else {
        await signupWithUsername(username, email, password);
        showToast('Account created! Check your email to verify your account.', 'success');
      }
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Authentication failed.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F7F5F0] flex items-center justify-center px-4 py-12 pb-28">
      <div className="w-full max-w-md vara-surface shadow-[6px_6px_0px_#0A0A0A] rounded-xl p-7 sm:p-8">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#0A0A0A] text-[#C8FF00] text-xs font-extrabold rounded-md mb-4">
          <ShieldCheck className="w-3.5 h-3.5 stroke-[2.4]" />
          <span>Vara Account</span>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#EAE6DC] border-[1.5px] border-[#0A0A0A] rounded-lg mb-5">
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={`py-2 text-xs font-extrabold rounded-md transition-colors cursor-pointer ${
              mode === 'signin'
                ? 'bg-[#0A0A0A] text-[#F7F5F0]'
                : 'text-[#0A0A0A] hover:bg-white/60'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`py-2 text-xs font-extrabold rounded-md transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-[#0A0A0A] text-[#F7F5F0]'
                : 'text-[#0A0A0A] hover:bg-white/60'
            }`}
          >
            Create Account
          </button>
        </div>

        <h1 className="text-2xl font-extrabold text-[#0A0A0A] tracking-tight">
          {mode === 'signin' ? 'Welcome back' : 'Join Vara'}
        </h1>
        <p className="mt-1 text-sm text-[#525252]">
          {mode === 'signin'
            ? 'Sign in with your username or email address.'
            : 'All new accounts start as verified buyers.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'signup' ? (
            <>
              <div>
                <label
                  htmlFor="auth-username"
                  className="block text-sm font-bold text-[#0A0A0A] mb-1"
                >
                  Username *
                </label>
                <div className="relative">
                  <AtSign className="w-4 h-4 text-[#525252] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-username"
                    type="text"
                    required
                    minLength={3}
                    maxLength={30}
                    autoCapitalize="none"
                    autoCorrect="off"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))}
                    placeholder="your_username"
                    className="w-full h-10 pl-9 pr-3 text-sm font-semibold bg-white border-[1.5px] border-[#0A0A0A] rounded-lg focus:outline-none focus:shadow-[2px_2px_0px_#0A0A0A]"
                  />
                </div>
                <p className="mt-1 text-[11px] font-medium text-[#525252]">
                  Unique, lowercase, no spaces (3–30 chars).
                </p>
              </div>

              <div>
                <label htmlFor="auth-email" className="block text-sm font-bold text-[#0A0A0A] mb-1">
                  Email Address *
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-10 px-3 text-sm font-medium bg-white border-[1.5px] border-[#0A0A0A] rounded-lg focus:outline-none focus:shadow-[2px_2px_0px_#0A0A0A]"
                />
              </div>
            </>
          ) : (
            <div>
              <label
                htmlFor="auth-identifier"
                className="block text-sm font-bold text-[#0A0A0A] mb-1"
              >
                Username or Email *
              </label>
              <input
                id="auth-identifier"
                type="text"
                required
                autoCapitalize="none"
                autoCorrect="off"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="your_username or you@example.com"
                className="w-full h-10 px-3 text-sm font-medium bg-white border-[1.5px] border-[#0A0A0A] rounded-lg focus:outline-none focus:shadow-[2px_2px_0px_#0A0A0A]"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-password" className="block text-sm font-bold text-[#0A0A0A] mb-1">
              Password *
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={mode === 'signup' ? 8 : 6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter your password'}
              className="w-full h-10 px-3 text-sm font-medium bg-white border-[1.5px] border-[#0A0A0A] rounded-lg focus:outline-none focus:shadow-[2px_2px_0px_#0A0A0A]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="vara-btn-accent w-full h-11 text-sm font-extrabold rounded-lg disabled:opacity-60 cursor-pointer"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'signin'
                ? 'Sign In'
                : 'Create Account & Send Verification'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="flex-1 h-px bg-[#0A0A0A]/20" />
          <span className="text-xs font-semibold text-[#525252]">or</span>
          <div className="flex-1 h-px bg-[#0A0A0A]/20" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={submitting}
          className="vara-btn-ink w-full h-11 px-4 flex items-center justify-center gap-3 text-sm font-bold rounded-lg disabled:opacity-60 cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#FFFFFF"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#C8FF00"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#F7F5F0"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#C8FF00"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>
      </div>
    </main>
  );
}
