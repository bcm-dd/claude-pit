import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { userApi, setUserEmail } from '../lib/api';
import CopyButton from '../components/ui/CopyButton';

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [inboxAddress, setInboxAddress] = useState('');
  const navigate = useNavigate();

  const signup = useMutation({
    mutationFn: (email) => userApi.signup(email),
    onSuccess: (data) => {
      setUserEmail(email);
      setInboxAddress(data.inboxAddress);
      setStep(1);
    }
  });

  return (
    <div className="min-h-screen bg-dark flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        {/* Step 0: Create inbox */}
        {step === 0 && (
          <div className="space-y-6">
            <div className="text-center">
              <div className="text-5xl mb-4">📬</div>
              <h1 className="text-2xl font-semibold text-white mb-2">
                Create your subscription inbox
              </h1>
              <p className="text-white/60">
                We'll generate a unique email address for your receipts
              </p>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              signup.mutate(email);
            }}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:border-accent"
                required
              />

              {signup.error && (
                <p className="text-red-400 text-sm mt-2">{signup.error.message}</p>
              )}

              <button
                type="submit"
                disabled={signup.isPending}
                className="w-full mt-4 btn-primary py-3 disabled:opacity-50"
              >
                {signup.isPending ? 'Creating...' : 'Create my inbox'}
              </button>
            </form>
          </div>
        )}

        {/* Step 1: Show inbox address */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">✉️</span>
              </div>
              <h1 className="text-2xl font-semibold text-white mb-2">
                Your inbox is ready!
              </h1>
              <p className="text-white/60">
                Forward your subscription receipts to:
              </p>
            </div>

            <div className="flex items-center gap-2 p-4 rounded-xl bg-white/5 border border-white/10">
              <code className="flex-1 text-accent font-mono text-lg truncate">
                {inboxAddress}
              </code>
              <CopyButton text={inboxAddress} />
            </div>

            <button
              onClick={() => setStep(2)}
              className="w-full btn-primary py-3"
            >
              Set up auto-forwarding
            </button>

            <button
              onClick={() => navigate('/calendar')}
              className="w-full btn-secondary py-3"
            >
              I'll do this later
            </button>
          </div>
        )}

        {/* Step 2: Forwarding instructions */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="text-center">
              <h1 className="text-2xl font-semibold text-white mb-2">
                Set up auto-forwarding
              </h1>
              <p className="text-white/60">
                Takes about 2 minutes
              </p>
            </div>

            <div className="card p-4 space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-xl">📧</span>
                <span className="text-white font-medium">Gmail</span>
              </div>

              <ol className="space-y-3 text-sm text-white/70">
                <li className="flex gap-2">
                  <span className="text-white/40">1.</span>
                  <span>Go to Gmail Settings → Filters and Blocked Addresses</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-white/40">2.</span>
                  <span>Click "Create a new filter"</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-white/40">3.</span>
                  <span>In "Has the words", enter: <code className="text-accent">receipt OR invoice OR billing</code></span>
                </li>
                <li className="flex gap-2">
                  <span className="text-white/40">4.</span>
                  <span>Click "Create filter", then check "Forward it to"</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-white/40">5.</span>
                  <span>Add <code className="text-accent">{inboxAddress}</code></span>
                </li>
              </ol>
            </div>

            <button
              onClick={() => setStep(3)}
              className="w-full btn-primary py-3"
            >
              I've set up forwarding
            </button>
          </div>
        )}

        {/* Step 3: Done */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">✨</span>
              </div>
              <h1 className="text-2xl font-semibold text-white mb-2">
                You're all set!
              </h1>
              <p className="text-white/60">
                New receipts will appear automatically. Forward a few existing receipts to get started.
              </p>
            </div>

            <div className="card p-4">
              <p className="text-white/70 text-sm">
                Search your inbox for "receipt" and forward 5-10 recent ones to <code className="text-accent">{inboxAddress}</code>
              </p>
            </div>

            <button
              onClick={() => navigate('/calendar')}
              className="w-full btn-primary py-3"
            >
              Go to my calendar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
