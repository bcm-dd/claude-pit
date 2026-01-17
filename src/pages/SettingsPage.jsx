import { useQuery } from '@tanstack/react-query';
import { userApi } from '../lib/api';
import CopyButton from '../components/ui/CopyButton';

export default function SettingsPage() {
  const { data: user, isLoading } = useQuery({
    queryKey: ['user'],
    queryFn: () => userApi.me()
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Settings</h1>
        <div className="card p-8 text-center text-white/60">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Settings</h1>
        <div className="card p-8 text-center">
          <p className="text-white/60 mb-4">You're not signed in.</p>
          <a href="/onboarding" className="btn-primary">
            Get Started
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Settings</h1>

      {/* Inbox Info */}
      <div className="card p-4 space-y-4">
        <h2 className="font-medium">Your Inbox</h2>
        <div className="flex items-center gap-2 p-3 rounded-lg bg-white/5">
          <code className="flex-1 text-accent font-mono truncate">
            {user.inboxAddress}
          </code>
          <CopyButton text={user.inboxAddress} />
        </div>
        <p className="text-sm text-white/60">
          Forward your subscription receipts to this address.
        </p>
      </div>

      {/* Stats */}
      <div className="card p-4 space-y-4">
        <h2 className="font-medium">Stats</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-2xl font-semibold">{user._count?.subscriptions || 0}</div>
            <div className="text-sm text-white/60">Subscriptions</div>
          </div>
          <div>
            <div className="text-2xl font-semibold">{user._count?.receipts || 0}</div>
            <div className="text-sm text-white/60">Receipts</div>
          </div>
        </div>
      </div>

      {/* Account */}
      <div className="card p-4 space-y-4">
        <h2 className="font-medium">Account</h2>
        <div className="text-sm text-white/60">
          <div>Email: {user.email}</div>
          <div>Joined: {new Date(user.createdAt).toLocaleDateString()}</div>
        </div>
      </div>

      {/* Forwarding Help */}
      <div className="card p-4 space-y-4">
        <h2 className="font-medium">Set Up Auto-Forwarding</h2>
        <div className="space-y-3 text-sm text-white/70">
          <p><strong>Gmail:</strong> Settings → Filters → Create filter with "receipt OR invoice" → Forward to your inbox</p>
          <p><strong>Outlook:</strong> Settings → Mail → Rules → Add rule to forward receipts</p>
        </div>
      </div>
    </div>
  );
}
