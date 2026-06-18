export function CardSkeleton({ className = "" }) {
  return (
    <div className={`glass-card p-6 animate-pulse ${className}`}>
      <div className="h-4 bg-white/[0.06] rounded w-1/3 mb-3" />
      <div className="h-8 bg-white/[0.08] rounded w-1/2 mb-2" />
      <div className="h-3 bg-white/[0.04] rounded w-2/3" />
    </div>
  );
}

export function TableRowSkeleton({ rows = 6 }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-14 rounded-xl bg-white/[0.03] animate-pulse"
        />
      ))}
    </div>
  );
}

export function ChartSkeleton({ height = 200 }) {
  return (
    <div
      className="rounded-xl bg-white/[0.03] animate-pulse"
      style={{ height }}
    />
  );
}

export function AlertSkeleton({ count = 4 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="glass-card p-4 animate-pulse">
          <div className="flex gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/[0.05]" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 bg-white/[0.07] rounded w-1/3" />
              <div className="h-3 bg-white/[0.04] rounded w-3/4" />
              <div className="h-3 bg-white/[0.03] rounded w-1/2" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
