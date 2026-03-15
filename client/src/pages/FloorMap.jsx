/**
 * FloorMap.jsx — Screen 2 (coming next)
 * Will display the 2D interactive table layout.
 * Stub for now — full implementation is next.
 */
import { Link } from 'react-router-dom';
import { Map, PenLine } from 'lucide-react';

export default function FloorMap() {
  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-hi">Floor Map</h1>
          <p className="text-sm text-lo mt-0.5">2D table layout — Ground Floor</p>
        </div>
        <Link to="/floor-map/edit" className="btn-secondary text-xs gap-1.5">
          <PenLine size={13} /> Edit Layout
        </Link>
      </div>

      <div className="card p-16 flex flex-col items-center justify-center text-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center">
          <Map size={28} className="text-accent" />
        </div>
        <div>
          <p className="text-hi font-bold text-base">Floor Map — Coming Next</p>
          <p className="text-lo text-sm mt-1 max-w-sm">
            Interactive 2D table layout with live status colors.<br />
            This is Screen 2 — being built now.
          </p>
        </div>
        <div className="flex gap-2">
          <span className="badge-base bg-free/10 text-free">Free</span>
          <span className="badge-base bg-occupied/10 text-occupied">Occupied</span>
          <span className="badge-base bg-booked/10 text-booked">Booked</span>
          <span className="badge-base bg-reserved/10 text-reserved">Reserved</span>
        </div>
      </div>
    </div>
  );
}
