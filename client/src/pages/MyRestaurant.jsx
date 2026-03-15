import { Store } from 'lucide-react';

export default function MyRestaurant() {
  return (
    <div className="animate-slide-up space-y-5">
      <div>
        <h1 className="text-lg font-bold text-hi">My Restaurant</h1>
        <p className="text-sm text-lo mt-0.5">Profile, reviews &amp; top orders — Screen 7</p>
      </div>
      <div className="card p-16 flex flex-col items-center justify-center text-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center">
          <Store size={28} className="text-accent" />
        </div>
        <div>
          <p className="text-hi font-bold">My Restaurant — Coming Soon</p>
          <p className="text-lo text-sm mt-1 max-w-sm">
            Restaurant profile, customer reviews, top dishes, and operational analytics.
          </p>
        </div>
      </div>
    </div>
  );
}
