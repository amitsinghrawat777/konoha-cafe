import React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Clock, CheckCircle2, UserCheck, CalendarRange, Trash2, Pencil,
  Phone, Users, CalendarDays, RefreshCw, Plus
} from 'lucide-react';

const STATUS_BADGE = {
  pending: 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200 border-yellow-200',
  confirmed: 'bg-green-100 text-green-700 hover:bg-green-200 border-green-200',
  seated: 'bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-200',
  completed: 'bg-gray-100 text-gray-700 hover:bg-gray-200 border-gray-200',
  cancelled: 'bg-red-100 text-red-700 hover:bg-red-200 border-red-200',
  'no-show': 'bg-orange-100 text-orange-700 hover:bg-orange-200 border-orange-200',
};

export default function ReservationList({
  bookings, loading, fetchData, openCreate, openEdit, handleDelete,
  handleStatusChange, filterDate, setFilterDate, filterStatus, setFilterStatus, STATUS_OPTIONS
}) {
  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
  const seatedCount = bookings.filter((b) => b.status === 'seated').length;
  const completedCount = bookings.filter((b) => b.status === 'completed').length;

  return (
    <div className="space-y-4 animate-slide-up">
      {/* KPI Row with visual enhancements */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Pending', value: pendingCount, icon: Clock, bg: 'bg-gradient-to-br from-yellow-50 to-yellow-100', color: 'text-yellow-600', trend: '+1 from yesterday' },
          { label: 'Confirmed', value: confirmedCount, icon: CheckCircle2, bg: 'bg-gradient-to-br from-green-50 to-green-100', color: 'text-green-600', trend: 'looking good' },
          { label: 'Seated', value: seatedCount, icon: UserCheck, bg: 'bg-gradient-to-br from-blue-50 to-blue-100', color: 'text-blue-600', trend: 'active now' },
          { label: 'Completed', value: completedCount, icon: CalendarRange, bg: 'bg-gradient-to-br from-gray-50 to-gray-100', color: 'text-gray-600', trend: 'today' },
        ].map(({ label, value, icon: Icon, bg, color, trend }) => (
          <Card key={label} className="hover:shadow-md transition-all border-[#e5e7eb]">
            <CardContent className={cn("p-4 rounded-xl", bg)}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-gray-600">{label}</span>
                <div className={cn('w-8 h-8 rounded-full flex items-center justify-center bg-white/60 shadow-sm')}>
                  <Icon size={14} className={color} />
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-[10px] text-gray-500 mt-1">{trend}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between flex-wrap gap-2 bg-white p-2 rounded-xl border border-[#e5e7eb] shadow-sm">
        <div className="flex gap-1.5 flex-wrap">
          <button onClick={() => setFilterStatus('')}
            className={cn(
              'text-[11px] font-medium px-3 py-1.5 rounded-lg border transition-all',
              !filterStatus ? 'bg-green-50 text-green-700 border-green-200 shadow-sm' : 'text-gray-500 border-transparent hover:bg-gray-50'
            )}>
            All
          </button>
          {STATUS_OPTIONS.map(s => (
            <button key={s} onClick={() => setFilterStatus(s)}
              className={cn(
                'text-[11px] font-medium px-3 py-1.5 rounded-lg border transition-all capitalize',
                filterStatus === s ? 'bg-green-50 text-green-700 border-green-200 shadow-sm' : 'text-gray-500 border-transparent hover:bg-gray-50'
              )}>
              {s}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Input type="date" className="w-auto h-8 text-xs bg-gray-50 border-gray-200" value={filterDate} onChange={e => setFilterDate(e.target.value)} />
        </div>
      </div>

      {/* Table */}
      <Card className="overflow-hidden shadow-sm border-[#e5e7eb]">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="py-16 text-center">
            <CalendarDays size={32} className="text-gray-300 mx-auto mb-3" />
            <p className="text-gray-700 font-medium text-sm">No reservations found</p>
            <p className="text-gray-400 text-xs mt-1">Change filters or create a new reservation</p>
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-gray-50/50">
              <TableRow>
                <TableHead className="font-medium text-gray-500 text-xs">Guest</TableHead>
                <TableHead className="font-medium text-gray-500 text-xs">Date & Time</TableHead>
                <TableHead className="font-medium text-gray-500 text-xs">Table</TableHead>
                <TableHead className="font-medium text-gray-500 text-xs">Party</TableHead>
                <TableHead className="font-medium text-gray-500 text-xs">Status</TableHead>
                <TableHead className="font-medium text-gray-500 text-xs">Source</TableHead>
                <TableHead className="text-right font-medium text-gray-500 text-xs">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map(b => (
                <TableRow 
                  key={b._id} 
                  className="hover:bg-gray-50 transition-colors cursor-pointer group"
                  onClick={(e) => {
                    // Prevent triggering if clicked on action buttons or status select
                    if (e.target.closest('button') || e.target.closest('select')) return;
                    openEdit(b);
                  }}
                >
                  <TableCell>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 group-hover:text-green-600 transition-colors">{b.clientName}</p>
                      <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5"><Phone size={9} />{b.clientPhone}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-0.5">
                      <p className="text-xs text-gray-700 flex items-center gap-1">
                        <CalendarDays size={10} className="text-gray-400" />
                        {new Date(b.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                      </p>
                      <p className="text-xs font-medium text-gray-600 flex items-center gap-1">
                        <Clock size={10} className="text-green-500" />{b.timeSlot}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    {b.tableId ? (
                      <span className="text-[11px] font-bold text-gray-700 bg-gray-100 border border-gray-200 px-2 py-0.5 rounded-md shadow-sm">
                        T-{String(b.tableId.number ?? '?').padStart(2, '0')}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400 italic">Unassigned</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-xs text-gray-700 font-medium">
                      <Users size={12} className="text-gray-400" /> {b.partySize}
                    </div>
                  </TableCell>
                  <TableCell>
                     {/* Interactive Select hiding behind Badges look */}
                     <select
                      value={b.status}
                      onChange={e => handleStatusChange(b._id, e.target.value)}
                      className={cn(
                        "text-[10px] font-semibold px-2 py-1 rounded-full outline-none cursor-pointer appearance-none text-center shadow-sm",
                        STATUS_BADGE[b.status] || 'bg-gray-100 text-gray-700'
                      )}
                      style={{ WebkitAppearance: 'none', MozAppearance: 'none' }}
                    >
                      {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                    </select>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[9px] uppercase tracking-wider text-gray-500 bg-gray-50">{b.source || 'phone'}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-green-50 hover:text-green-600 transition-colors" onClick={(e) => { e.stopPropagation(); openEdit(b); }}>
                        <Pencil size={14} />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-red-400 hover:text-red-600 hover:bg-red-50 transition-colors" onClick={(e) => { e.stopPropagation(); handleDelete(b._id); }}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}

