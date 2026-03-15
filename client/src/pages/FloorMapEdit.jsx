import { Link } from 'react-router-dom';
import { PenLine } from 'lucide-react';

export default function FloorMapEdit() {
  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-hi">Edit Layout</h1>
          <p className="text-sm text-lo mt-0.5">Drag-and-drop table editor</p>
        </div>
        <Link to="/floor-map" className="btn-secondary text-xs">← Back to View</Link>
      </div>
      <div className="card p-16 flex flex-col items-center justify-center text-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center">
          <PenLine size={28} className="text-accent" />
        </div>
        <div>
          <p className="text-hi font-bold text-base">Floor Layout Editor — Coming Soon</p>
          <p className="text-lo text-sm mt-1 max-w-sm">
            Drag &amp; drop tables, add walls, decorations and zones.
            Uses @dnd-kit/core for smooth interactions.
          </p>
        </div>
      </div>
    </div>
  );
}
