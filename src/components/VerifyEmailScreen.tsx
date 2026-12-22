import { useState } from 'react';
import { LogOut, MailCheck, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getFriendlyErrorMessage } from '../firebase';

interface VerifyEmailScreenProps {
  title?: string;
  subtitle?: string;
  onVerified?: () => void;
}

export function VerifyEmailScreen({
  title = 'Verify Your Email',
  subtitle = 'Check your inbox (and spam folder) and click the verification link we sent you to unlock checkout, seller tools, and account access.',
  onVerified,
}: VerifyEmailScreenProps) {
  const { user, resendVerificationEmail, refreshVerificationStatus, logout } = useAuth();
  const { showToast } = useToast();
  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleResend = async () => {
    setResending(true);
    try {
      await resendVerificationEmail();
      showToast('Verification email sent. Please check your inbox and spam folder.', 'success');
    } catch (error) {
      showToast(
        getFriendlyErrorMessage(error, 'Could not resend verification email. Try again shortly.'),
        'error'
      );
    } finally {
      setResending(false);
    }
  };

  const handleRefresh = async () => {
    setChecking(true);
    try {
      const verified = await refreshVerificationStatus();
      if (verified) {
        showToast('Email verified! Welcome to Vara.', 'success');
        onVerified?.();
      } else {
        showToast('Email is not verified yet. Click the link in your inbox, then refresh.', 'info');
      }
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Could not check verification status.'), 'error');
    } finally {
      setChecking(false);
    }
  };

  return (
    <section className="max-w-lg mx-auto px-4 py-14">
      <div className="bg-[#0A0A0A] text-[#F7F5F0] border-[1.5px] border-[#0A0A0A] shadow-[6px_6px_0px_#C8FF00] rounded-xl p-7 sm:p-9 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-[#C8FF00] text-[#0A0A0A] mb-5">
          <MailCheck className="w-7 h-7 stroke-[2.2]" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-2.5 text-sm text-[#D4D4D4] leading-relaxed">{subtitle}</p>

        {user?.email && (
          <div className="mt-5 px-4 py-2.5 rounded-lg bg-white/10 border border-white/15 text-sm font-bold text-[#C8FF00] break-all">
            {user.email}
          </div>
        )}

        <div className="mt-7 space-y-3">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={checking}
            className="vara-btn-accent w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-extrabold rounded-lg disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Checking...' : "I've Verified — Refresh"}</span>
          </button>

          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="w-full py-2.5 px-5 text-sm font-bold text-[#F7F5F0] bg-transparent border-[1.5px] border-white/30 rounded-lg hover:border-[#C8FF00] hover:text-[#C8FF00] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {resending ? 'Sending...' : 'Resend Verification Email'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#A3A3A3] hover:text-white cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out and use a different account</span>
        </button>
      </div>
    </section>
  );
}
