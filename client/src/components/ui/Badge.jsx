const variants = {
  free: 'bg-green-500/15 text-green-400',
  occupied: 'bg-orange-500/15 text-orange-400',
  booked: 'bg-blue-500/15 text-blue-400',
  reserved: 'bg-purple-500/15 text-purple-400',
  pending: 'bg-yellow-500/15 text-yellow-400',
  confirmed: 'bg-blue-500/15 text-blue-400',
  completed: 'bg-green-500/15 text-green-400',
  cancelled: 'bg-red-500/15 text-red-400',
  active: 'bg-orange-500/15 text-orange-400',
  default: 'bg-gray-500/15 text-gray-400',
  vip: 'bg-yellow-500/15 text-yellow-400',
};

export default function Badge({ label, variant = 'default', dot = true }) {
  const cls = variants[variant] || variants.default;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />}
      {label}
    </span>
  );
}
