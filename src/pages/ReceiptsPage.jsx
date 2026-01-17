import { useQuery } from '@tanstack/react-query';
import { receiptApi } from '../lib/api';

export default function ReceiptsPage() {
  const { data: receipts, isLoading } = useQuery({
    queryKey: ['receipts'],
    queryFn: () => receiptApi.list()
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Receipts</h1>
        <div className="card p-8 text-center text-white/60">Loading...</div>
      </div>
    );
  }

  if (!receipts?.length) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Receipts</h1>
        <div className="card p-8 text-center">
          <div className="text-4xl mb-4">📧</div>
          <h2 className="text-lg font-medium mb-2">No receipts yet</h2>
          <p className="text-white/60">
            Forward your subscription receipts to your inbox address to see them here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Receipts</h1>
        <span className="text-sm text-white/60">
          {receipts.length} receipts
        </span>
      </div>

      <div className="space-y-2">
        {receipts.map(receipt => (
          <div key={receipt.id} className="card p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-medium truncate">
                    {receipt.merchantName || 'Unknown'}
                  </h3>
                  <StatusBadge status={receipt.parseStatus} />
                </div>
                <p className="text-sm text-white/60 truncate mb-1">
                  {receipt.subject}
                </p>
                <div className="flex items-center gap-4 text-xs text-white/40">
                  <span>{receipt.fromAddress}</span>
                  <span>{new Date(receipt.receivedAt).toLocaleDateString()}</span>
                </div>
              </div>

              {receipt.amount && (
                <div className="text-right">
                  <div className="text-lg font-medium text-accent">
                    ${receipt.amount.toFixed(2)}
                  </div>
                  {receipt.cadence && (
                    <div className="text-xs text-white/40">{receipt.cadence}</div>
                  )}
                </div>
              )}
            </div>

            {receipt.subscription && (
              <div className="mt-3 pt-3 border-t border-dark-border">
                <div className="text-xs text-white/40">
                  Linked to: <span className="text-white/60">{receipt.subscription.displayName}</span>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    parsed: 'bg-green-500/20 text-green-400',
    pending: 'bg-yellow-500/20 text-yellow-400',
    needs_review: 'bg-orange-500/20 text-orange-400',
    failed: 'bg-red-500/20 text-red-400'
  };

  return (
    <span className={`text-xs px-2 py-0.5 rounded-full ${styles[status] || styles.pending}`}>
      {status.replace('_', ' ')}
    </span>
  );
}
