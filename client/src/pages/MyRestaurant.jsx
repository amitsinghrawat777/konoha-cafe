import { useState } from 'react';
import {
  Phone, Star, ExternalLink, MapPin, Clock, ChevronDown, ChevronRight,
  Instagram, MessageCircle, Link2, Pencil, Globe, Store, UtensilsCrossed,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/Badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import config from '../config/env';

/* ── Static mock data (replace with API when ready) ── */
const RESTAURANT = {
  name: 'Konoha Cafe',
  phone: '+91-135-000-9999',
  address: '15 Rajpur Road, Dehradun, Uttarakhand 248001',
  description:
    'Konoha Cafe is a cozy, anime-themed restaurant nestled in the heart of Dehradun. Inspired by the Hidden Leaf Village, our space blends warm wood accents, soft lighting, and hand-drawn murals to create an atmosphere where you want to stay for hours. Our menu features authentic Japanese ramen, sushi, and Asian fusion dishes crafted with fresh local ingredients. An ideal place for fans and food lovers alike.',
  rating: 4.8,
  reviewCount: 52,
  googleRating: 4.8,
  googleReviews: 52,
  appRating: 4.3,
  appReviews: 27,
  social: {
    instagram: '#',
    telegram: '#',
    whatsapp: '#',
    website: '#',
  },
};

const TOP_ORDERS = [
  { name: 'Naruto Ramen',        desc: 'Miso broth, naruto fish cake, bamboo shoots', weight: '480g', time: '20-25 min', price: 349 },
  { name: 'Salmon Sushi Set',    desc: 'Fresh salmon, avocado, cucumber, soy sauce',   weight: '360g', time: '15-20 min', price: 449 },
  { name: 'Kakashi Tempura',     desc: 'Shrimp, sweet potato, zucchini, dipping sauce', weight: '320g', time: '15-18 min', price: 289 },
  { name: 'Akatsuki Dark Ramen', desc: 'Squid ink broth, spicy chicken, soft egg',      weight: '520g', time: '22-28 min', price: 379 },
  { name: 'Sakura Mochi Set',    desc: 'Pink mochi, red bean paste, matcha powder',    weight: '180g', time: '5-8 min',   price: 199 },
];

const RATING_DIST = [
  { star: 5, count: 40 },
  { star: 4, count: 10 },
  { star: 3, count: 2  },
  { star: 2, count: 0  },
  { star: 1, count: 0  },
];

const DISH_EMOJIS = ['\u{1F35C}', '\u{1F363}', '\u{1F364}', '\u{1F35C}', '\u{1F361}'];

function Stars({ rating, size = 14 }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} size={size} className={i <= Math.round(rating) ? 'text-amber-400 fill-amber-400' : 'text-gray-200 fill-gray-200'} />
      ))}
    </div>
  );
}

export default function MyRestaurant() {
  const [expanded, setExpanded] = useState(false);

  const shortDesc = RESTAURANT.description.slice(0, 200) + '\u2026';

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">My Restaurant</h1>
          <p className="text-[11px] text-gray-400 mt-0.5">Manage your restaurant profile and public information</p>
        </div>
        <Button variant="outline" size="sm" className="gap-1.5 h-8 text-xs">
          <Pencil size={11} /> Edit Profile
        </Button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'App Rating', value: RESTAURANT.appRating, sub: `${RESTAURANT.appReviews} reviews`, icon: Star, bg: 'bg-amber-100', color: 'text-amber-600' },
          { label: 'Google Rating', value: RESTAURANT.googleRating, sub: `${RESTAURANT.googleReviews} reviews`, icon: Star, bg: 'bg-blue-100', color: 'text-blue-500' },
          { label: 'Top Dishes', value: TOP_ORDERS.length, sub: 'Most ordered', icon: UtensilsCrossed, bg: 'bg-green-100', color: 'text-green-600' },
          { label: 'Total Reviews', value: RESTAURANT.reviewCount, sub: 'All platforms', icon: Store, bg: 'bg-purple-100', color: 'text-purple-500' },
        ].map(({ label, value, sub, icon: Icon, bg, color }) => (
          <Card key={label} className="hover:border-[#d1d5db] transition-all">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] text-gray-400">{label}</span>
                <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center', bg)}>
                  <Icon size={14} className={color} />
                </div>
              </div>
              <p className="text-xl font-bold text-gray-900">{value}</p>
              <p className="text-[11px] text-gray-400 mt-0.5">{sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex gap-4 items-start">
        {/* Left Profile Card */}
        <Card className="w-64 shrink-0 overflow-hidden">
          {/* Cover */}
          <div className="h-28 bg-gradient-to-br from-amber-900 via-amber-800 to-green-900 relative overflow-hidden">
            <div
              className="absolute inset-0 bg-cover bg-center opacity-60"
              style={{ backgroundImage: `url('${config.restaurantCoverImageUrl}')` }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          </div>

          <CardContent className="px-4 pb-4 -mt-8 relative">
            {/* Logo */}
            <div className="w-14 h-14 rounded-full bg-green-600 border-4 border-white shadow-lg flex items-center justify-center mb-3">
              <span className="text-white text-xl font-bold">{'\u{1F35C}'}</span>
            </div>

            <h2 className="font-bold text-gray-900 text-base leading-tight">{RESTAURANT.name}</h2>
            <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
              <Phone size={10} /> {RESTAURANT.phone}
            </p>

            {/* App rating */}
            <div className="flex items-center gap-1.5 mt-2">
              <Star size={13} className="text-amber-400 fill-amber-400" />
              <span className="text-sm font-bold text-gray-900">{RESTAURANT.appRating}</span>
              <span className="text-xs text-green-600">({RESTAURANT.appReviews} reviews)</span>
            </div>

            {/* Google */}
            <div className="flex items-center gap-2 mt-2 p-2 bg-gray-50 rounded-xl border border-[#e5e7e0]">
              <div className="w-5 h-5 shrink-0">
                <svg viewBox="0 0 24 24" className="w-full h-full">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
              </div>
              <span className="text-xs font-medium text-gray-600">Google</span>
              <span className="text-xs font-bold text-gray-900 ml-auto">{RESTAURANT.googleRating}</span>
              <Star size={11} className="text-amber-400 fill-amber-400" />
            </div>

            {/* Social */}
            <div className="flex items-center gap-2 mt-3">
              {[
                { icon: Instagram, label: 'Instagram' },
                { icon: MessageCircle, label: 'Telegram' },
                { icon: MessageCircle, label: 'WhatsApp' },
                { icon: Globe, label: 'Website' },
                { icon: Link2, label: 'Link' },
              ].map(({ icon: Icon, label }) => (
                <button key={label} title={label}
                  className="w-7 h-7 rounded-full bg-gray-100 border border-[#e5e7e0] flex items-center justify-center text-gray-500 hover:bg-gray-200 hover:text-gray-700 transition-colors">
                  <Icon size={13} />
                </button>
              ))}
            </div>

            <Button className="w-full mt-4 gap-1.5" size="sm">
              <Pencil size={12} /> Edit
            </Button>
          </CardContent>
        </Card>

        {/* Right Content */}
        <div className="flex-1 space-y-4 min-w-0">
          {/* About */}
          <Card>
            <CardHeader>
              <CardTitle>About restaurant</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 leading-relaxed">
                {expanded ? RESTAURANT.description : shortDesc}
              </p>
              <button onClick={() => setExpanded(v => !v)}
                className="flex items-center gap-1 text-sm text-green-600 hover:text-green-700 font-medium mt-2 transition-colors">
                {expanded ? 'Show less' : 'Read more'}
                <ChevronDown size={14} className={cn('transition-transform', expanded && 'rotate-180')} />
              </button>
            </CardContent>
          </Card>

          {/* Top 5 orders */}
          <Card>
            <CardHeader>
              <CardTitle>Top 5 orders</CardTitle>
              <CardDescription>Most popular dishes by order count</CardDescription>
            </CardHeader>
            <Separator />
            <CardContent className="p-0">
              {TOP_ORDERS.map((dish, i) => (
                <div key={dish.name}
                  className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors cursor-pointer group border-b border-[#e5e7e0] last:border-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-50 to-amber-100 border border-[#e5e7e0] flex items-center justify-center text-lg shrink-0">
                    {DISH_EMOJIS[i]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 leading-tight">{dish.name}</p>
                    <p className="text-xs text-gray-400 truncate mt-0.5">{dish.desc}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[10px] text-gray-400">{dish.weight}</span>
                      <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
                        <Clock size={9} /> {dish.time}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold text-gray-900">{'\u20B9'} {dish.price}</span>
                    <ChevronRight size={14} className="text-gray-300 group-hover:text-green-500 transition-colors" />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Reviews */}
          <Card>
            <CardHeader>
              <CardTitle>Reviews</CardTitle>
              <CardDescription>Rating distribution across all platforms</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-start gap-6">
                <div className="text-center shrink-0">
                  <p className="text-4xl font-bold text-gray-900">{RESTAURANT.rating}</p>
                  <Stars rating={RESTAURANT.rating} size={16} />
                  <p className="text-xs text-gray-400 mt-1">{RESTAURANT.reviewCount} reviews</p>
                </div>
                <div className="flex-1 space-y-1.5">
                  {RATING_DIST.map(({ star, count }) => {
                    const pct = RESTAURANT.reviewCount > 0 ? (count / RESTAURANT.reviewCount) * 100 : 0;
                    return (
                      <div key={star} className="flex items-center gap-2">
                        <span className="text-xs text-gray-500 w-3 text-right">{star}</span>
                        <Star size={10} className="text-amber-400 fill-amber-400 shrink-0" />
                        <div className="flex-1 bg-gray-100 rounded-full h-1.5 overflow-hidden">
                          <div className="h-full bg-amber-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-gray-400 w-5 text-right">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Address */}
          <Card>
            <CardHeader>
              <CardTitle>Address</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-gray-100 rounded-xl h-32 flex items-center justify-center mb-3 overflow-hidden relative">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-green-50 to-blue-100 opacity-80" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-8 h-8 rounded-full bg-green-600 border-4 border-white shadow-lg flex items-center justify-center">
                    <MapPin size={14} className="text-white fill-white" />
                  </div>
                </div>
                <div className="absolute bottom-2 right-2">
                  <Button variant="outline" size="sm" className="h-7 text-[11px] gap-1 bg-white">
                    Open in Maps <ExternalLink size={10} />
                  </Button>
                </div>
              </div>
              <p className="text-sm text-gray-700 flex items-start gap-1.5">
                <MapPin size={13} className="text-gray-400 mt-0.5 shrink-0" />
                {RESTAURANT.address}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
