import React from 'react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Clock, User } from 'lucide-react';

const HOURS = Array.from({ length: 13 }, (_, i) => i + 11); // 11 to 23 (11 AM to 11 PM)

const STATUS_COLORS = {
  pending: 'bg-yellow-100 border-yellow-300 text-yellow-800',
  confirmed: 'bg-green-100 border-green-300 text-green-800',
  seated: 'bg-blue-100 border-blue-300 text-blue-800',
  completed: 'bg-gray-100 border-gray-300 text-gray-800',
  cancelled: 'bg-red-100 border-red-300 text-red-800',
  'no-show': 'bg-orange-100 border-orange-300 text-orange-800',
};

// Helper: parse time string (e.g., "14:30") to minutes from midnight
const parseTime = (timeStr) => {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + (m || 0);
};

export default function ReservationCalendar({ bookings, tables, filterDate, openEdit }) {
  const START_MINUTES = 11 * 60; // 11:00 AM
  const END_MINUTES = 23 * 60; // 11:00 PM
  const TOTAL_MINUTES = END_MINUTES - START_MINUTES;

  // Filter bookings to those matching the selected date and actually having a table assigned
  // For the calendar, we assume to show currently selected date's bookings
  const tableRows = tables.map(table => {
    const tableBookings = bookings.filter(b => b.tableId?._id === table._id);
    return { ...table, bookings: tableBookings };
  });

  return (
    <Card className="p-4 overflow-x-auto border-[#e5e7eb] shadow-sm animate-slide-up bg-white">
      <div className="min-w-[800px]">
        {/* Header timeline */}
        <div className="flex ml-24 border-b border-gray-200">
          {HOURS.map((hour) => (
            <div key={hour} className="flex-1 text-[10px] font-medium text-gray-400 pb-2 text-center border-l border-gray-100 relative">
              <span className="-ml-6 bg-white px-1">
                {hour > 12 ? `${hour - 12} PM` : hour === 12 ? '12 PM' : `${hour} AM`}
              </span>
            </div>
          ))}
        </div>

        {/* Rows */}
        <div className="relative mt-2">
          {tableRows.map((table, i) => (
            <div key={table._id} className="group relative flex items-center h-16 border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
              {/* Y-Axis Label */}
              <div className="w-24 shrink-0 pr-4 flex flex-col justify-center sticky left-0 bg-white z-10 group-hover:bg-gray-50/50 transition-colors">
                <span className="text-sm font-bold text-gray-700">T-{String(table.number ?? '?').padStart(2, '0')}</span>
                <span className="text-[10px] text-gray-400">{table.capacity} Seats</span>
              </div>

              {/* Timeline Track */}
              <div className="flex-1 h-full relative border-l border-gray-200">
                {/* Hourly Grid Lines */}
                <div className="absolute inset-0 flex pointer-events-none">
                  {HOURS.slice(0, -1).map(h => (
                    <div key={h} className="flex-1 border-r border-gray-100/50" />
                  ))}
                </div>

                {/* Booking Blocks */}
                {table.bookings.map(booking => {
                  const bookingTime = parseTime(booking.timeSlot);
                  if (bookingTime < START_MINUTES || bookingTime > END_MINUTES) return null;

                  // Assume default duration is 90 minutes. 
                  const DURATION = 90;
                  const leftPercent = ((bookingTime - START_MINUTES) / TOTAL_MINUTES) * 100;
                  const widthPercent = (DURATION / TOTAL_MINUTES) * 100;

                  return (
                    <div
                      key={booking._id}
                      onClick={() => openEdit(booking)}
                      className={cn(
                        "absolute top-1.5 bottom-1.5 rounded-lg border shadow-sm p-1.5 cursor-pointer hover:shadow-md transition-all z-20 overflow-hidden",
                        STATUS_COLORS[booking.status] || STATUS_COLORS['pending']
                      )}
                      style={{ left: `${leftPercent}%`, width: `${widthPercent}%` }}
                      draggable
                    >
                      <div className="font-semibold text-[11px] truncate">{booking.clientName}</div>
                      <div className="flex items-center gap-2 mt-0.5 opacity-80">
                        <span className="flex items-center gap-0.5 text-[9px]"><Clock size={9}/> {booking.timeSlot}</span>
                        <span className="flex items-center gap-0.5 text-[9px]"><User size={9}/> {booking.partySize}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          
          {tables.length === 0 && (
            <div className="py-8 text-center text-sm text-gray-400">No tables found.</div>
          )}
        </div>
      </div>
    </Card>
  );
}
