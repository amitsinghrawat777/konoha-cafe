export default function StatCard({ title, value, subtitle, icon: Icon, color = 'orange', trend }) {
  const colorMap = {
    orange: 'bg-orange-500/15 text-orange-400',
    green: 'bg-green-500/15 text-green-400',
    blue: 'bg-blue-500/15 text-blue-400',
    purple: 'bg-purple-500/15 text-purple-400',
    red: 'bg-red-500/15 text-red-400',
  };

  return (
    <div className="card animate-fade-in flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-brand-muted text-xs font-medium uppercase tracking-wide">{title}</p>
          <p className="text-white text-2xl font-bold mt-1 leading-none">{value}</p>
          {subtitle && <p className="text-brand-muted text-xs mt-1">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl ${colorMap[color]}`}>
            <Icon size={18} />
          </div>
        )}
      </div>
      {trend !== undefined && (
        <div className="flex items-center gap-1">
          <span className={`text-xs font-medium ${trend >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
          <span className="text-brand-muted text-xs">vs yesterday</span>
        </div>
      )}
    </div>
  );
}
