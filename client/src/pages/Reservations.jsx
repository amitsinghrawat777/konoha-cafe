import { CalendarRange } from 'lucide-react';

export default function Reservations() {
  return (
    <div className="animate-slide-up space-y-5">
      <div>
        <h1 className="text-lg font-bold text-hi">Reservations</h1>
        <p className="text-sm text-lo mt-0.5">Timeline calendar view per table — Screen 8</p>
      </div>
      <div className="card p-16 flex flex-col items-center justify-center text-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center">
          <CalendarRange size={28} className="text-accent" />
        </div>
        <div>
          <p className="text-hi font-bold">Reservations Calendar — Coming Soon</p>
          <p className="text-lo text-sm mt-1 max-w-sm">
            Timeline view per table with drag-to-resize booking blocks, conflict detection, and walk-in management.
          </p>
        </div>
      </div>
    </div>
  );
}
