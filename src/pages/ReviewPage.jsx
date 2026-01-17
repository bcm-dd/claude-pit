import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { subscriptionApi } from '../lib/api';

export default function ReviewPage() {
  const queryClient = useQueryClient();

  const { data: subscriptions, isLoading } = useQuery({
    queryKey: ['subscriptions', 'unconfirmed'],
    queryFn: () => subscriptionApi.list('unconfirmed')
  });

  const confirmMutation = useMutation({
    mutationFn: (id) => subscriptionApi.confirm(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
    }
  });

  const hideMutation = useMutation({
    mutationFn: (id) => subscriptionApi.hide(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Review</h1>
        <div className="card p-8 text-center text-white/60">Loading...</div>
      </div>
    );
  }

  if (!subscriptions?.length) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Review</h1>
        <div className="card p-8 text-center">
          <div className="text-4xl mb-4">✓</div>
          <h2 className="text-lg font-medium mb-2">All caught up!</h2>
          <p className="text-white/60">
            No subscriptions need review. Forward more receipts to detect new subscriptions.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Review</h1>
        <span className="text-sm text-white/60">
          {subscriptions.length} to review
        </span>
      </div>

      <div className="space-y-3">
        {subscriptions.map(sub => (
          <div key={sub.id} className="card p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-medium truncate">{sub.displayName}</h3>
                  {sub.planName && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-white/60">
                      {sub.planName}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4 text-sm text-white/60">
                  <span className="text-accent font-medium">
                    ${sub.amount?.toFixed(2)}/{sub.cadence === 'yearly' ? 'yr' : 'mo'}
                  </span>
                  {sub.nextExpectedAt && (
                    <span>
                      Next: {new Date(sub.nextExpectedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <ConfidenceBadge score={sub.confidenceScore} />
                  <span className="text-xs text-white/40">
                    {sub._count?.receipts || 0} receipt(s)
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => hideMutation.mutate(sub.id)}
                  disabled={hideMutation.isPending}
                  className="btn-secondary text-sm"
                >
                  Hide
                </button>
                <button
                  onClick={() => confirmMutation.mutate(sub.id)}
                  disabled={confirmMutation.isPending}
                  className="btn-primary text-sm"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ConfidenceBadge({ score }) {
  const percentage = Math.round(score * 100);
  let color = 'bg-red-500/20 text-red-400';
  if (score >= 0.8) color = 'bg-green-500/20 text-green-400';
  else if (score >= 0.5) color = 'bg-yellow-500/20 text-yellow-400';

  return (
    <span className={`text-xs px-2 py-0.5 rounded-full ${color}`}>
      {percentage}% confident
    </span>
  );
}
