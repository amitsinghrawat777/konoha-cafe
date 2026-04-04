import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Users, Phone, User, CalendarDays, Clock, FileText, CheckCircle2 } from 'lucide-react';

const PARTY_SIZES = [2, 4, 6, 8, '8+'];

export default function ReservationSheet({
  isOpen, onClose, editBooking, form, setForm, handleSubmit, tables, STATUS_OPTIONS
}) {
  const f = (v, key) => setForm((prev) => ({ ...prev, [key]: v }));

  // Mock table groupings based on number since location might not exist
  const getTableType = (num) => {
    if (num <= 3) return 'Window Area';
    if (num <= 8) return 'Main Hall';
    return 'Private Room';
  };

  const groupedTables = tables.reduce((acc, t) => {
    const type = getTableType(t.number);
    if (!acc[type]) acc[type] = [];
    acc[type].push(t);
    return acc;
  }, {});

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full sm:max-w-[450px] p-0 flex flex-col bg-gray-50/50">
        <SheetHeader className="p-6 pb-2 border-b border-gray-100 bg-white shadow-sm z-10">
          <SheetTitle className="text-xl font-bold flex items-center gap-2">
            {editBooking ? 'Edit Reservation' : 'New Reservation'}
          </SheetTitle>
          <p className="text-xs text-gray-400 mt-1">
            {editBooking ? 'Update details for the selected booking.' : 'Enter guest details and table assignment.'}
          </p>
        </SheetHeader>

        <ScrollArea className="flex-1 p-6">
          <form id="reservation-form" onSubmit={handleSubmit} className="space-y-6 pb-6">
            
            {/* Guest Info */}
            <div className="space-y-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
              <h3 className="text-sm font-semibold flex items-center gap-1.5"><User size={14} className="text-green-600"/> Guest Details</h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Client Name *</label>
                  <Input value={form.clientName} onChange={e => f(e.target.value, 'clientName')} required placeholder="e.g. John Doe" className="bg-gray-50 border-gray-200" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Phone Number *</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={12} />
                    <Input value={form.clientPhone} onChange={e => f(e.target.value, 'clientPhone')} required placeholder="+91 9876543210" className="pl-8 bg-gray-50 border-gray-200" />
                  </div>
                </div>
              </div>
            </div>

            {/* Time & Date */}
            <div className="space-y-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
              <h3 className="text-sm font-semibold flex items-center gap-1.5"><CalendarDays size={14} className="text-blue-600"/> When</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Date *</label>
                  <Input type="date" value={form.date} onChange={e => f(e.target.value, 'date')} required className="bg-gray-50 border-gray-200 text-xs" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Time *</label>
                  <Input type="time" value={form.timeSlot} onChange={e => f(e.target.value, 'timeSlot')} required className="bg-gray-50 border-gray-200 text-xs" />
                </div>
              </div>
            </div>

            {/* Party & Table Assignment */}
            <div className="space-y-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
              <h3 className="text-sm font-semibold flex items-center gap-1.5"><Users size={14} className="text-purple-600"/> Party & Placement</h3>
              
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Party Size *</label>
                <div className="flex flex-wrap gap-2">
                  {PARTY_SIZES.map(size => {
                    const isSelected = size === form.partySize || (size === '8+' && form.partySize >= 8);
                    return (
                      <button 
                        key={size}
                        type="button" 
                        onClick={() => f(size === '8+' ? 8 : size, 'partySize')}
                        className={cn(
                          "px-3 py-1.5 text-xs font-medium rounded-lg border transition-all",
                          isSelected ? "bg-purple-50 text-purple-700 border-purple-200 shadow-sm" : "bg-white text-gray-500 border-gray-200 hover:bg-gray-50"
                        )}
                      >
                        {size}
                      </button>
                    )
                  })}
                  {(form.partySize > 8 || ![2,4,6,8].includes(form.partySize)) && form.partySize > 0 && form.partySize < 8 && (
                    <div className="flex items-center ml-2 border-l border-gray-200 pl-2">
                       <Input type="number" min={1} value={form.partySize} onChange={e => f(+e.target.value, 'partySize')} className="h-7 w-16 text-xs bg-gray-50 p-1 px-2" />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-500 mb-2 block">Table Assignment *</label>
                <div className="space-y-3">
                  {Object.entries(groupedTables).map(([area, areaTables]) => (
                    <div key={area}>
                      <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">{area}</p>
                      <div className="flex gap-2 flex-wrap">
                        {areaTables.map(t => {
                          const isSelected = form.tableId === t._id;
                          return (
                            <button
                              key={t._id}
                              type="button"
                              onClick={() => f(t._id, 'tableId')}
                              className={cn(
                                "flex flex-col items-start p-2 rounded-lg border w-[68px] transition-all relative overflow-hidden",
                                isSelected ? "border-green-400 bg-green-50 shadow-sm" : "border-gray-200 bg-gray-50 hover:border-gray-300"
                              )}
                            >
                              {isSelected && <div className="absolute top-0 right-0 w-4 h-4 bg-green-400 rounded-bl-lg flex items-center justify-center"><CheckCircle2 size={10} className="text-white" /></div>}
                              <span className={cn("text-xs font-bold", isSelected ? "text-green-700" : "text-gray-700")}>T-{t.number}</span>
                              <span className="text-[9px] text-gray-400">{t.capacity}px</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Additional Info */}
            <div className="space-y-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
              <h3 className="text-sm font-semibold flex items-center gap-1.5"><FileText size={14} className="text-orange-600"/> Additional Details</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Occasion</label>
                  <Input value={form.occasion} onChange={e => f(e.target.value, 'occasion')} placeholder="e.g. Birthday" className="bg-gray-50 border-gray-200 text-xs" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Source</label>
                  <select
                    className="flex h-9 w-full rounded-[10px] border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-green-500/70 focus:ring-1 focus:ring-green-500/20 transition-colors"
                    value={form.source} onChange={e => f(e.target.value, 'source')}
                  >
                    <option value="phone">Phone</option>
                    <option value="walk-in">Walk-in</option>
                    <option value="online">Online</option>
                    <option value="app">App</option>
                  </select>
                </div>
              </div>
              
              {editBooking && (
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Status</label>
                  <select
                    className="flex h-9 w-full rounded-[10px] border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-green-500/70 focus:ring-1 focus:ring-green-500/20 transition-colors capitalize font-medium"
                    value={form.status} onChange={e => f(e.target.value, 'status')}
                  >
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Notes</label>
                <textarea
                  className="flex w-full rounded-[10px] border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-green-500/70 focus:ring-1 focus:ring-green-500/20 transition-colors resize-none"
                  rows={2} value={form.notes} onChange={e => f(e.target.value, 'notes')} placeholder="Special requests..." />
              </div>
            </div>

          </form>
        </ScrollArea>

        <SheetFooter className="p-4 bg-white border-t border-gray-100 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.02)] z-10">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="reservation-form" className="flex-1 ml-2">{editBooking ? 'Update Changes' : 'Confirm Booking'}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
