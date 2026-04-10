import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/input';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';
import {
  Plus, Pencil, Search, Phone, Mail,
  UserCheck, UserX, Users, RefreshCw, ChefHat, Shield,
} from 'lucide-react';

import AddEmployeeModal from '../components/employees/AddEmployeeModal';
import EditEmployeeModal from '../components/employees/EditEmployeeModal';

const ROLES = ['manager', 'waiter', 'chef', 'bartender', 'host', 'cashier', 'delivery'];

const ROLE_BADGE = {
  manager:   'purple',
  chef:      'orange',
  waiter:    'info',
  bartender: 'warning',
  host:      'success',
  cashier:   'default',
  delivery:  'muted',
};

const AVATARS = ['\u{1F9D1}\u200D\u{1F373}', '\u{1F468}\u200D\u{1F373}', '\u{1F469}\u200D\u{1F373}', '\u{1F9D1}\u200D\u{1F4BC}', '\u{1F46E}', '\u{1F9B8}', '\u{1F9D9}', '\u{1F469}\u200D\u{1F4BC}'];

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  
  // Modal states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editMember, setEditMember] = useState(null);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await api.get('/employees');
      setEmployees(res.data.data);
    } catch { toast.error('Failed to load employees'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

  const filtered = employees.filter(m => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) || m.phone.includes(search);
    const matchRole = roleFilter === 'all' || m.role === roleFilter;
    return matchSearch && matchRole;
  });

  const activeCount = employees.filter(m => m.isActive).length;
  const roleCounts = Object.fromEntries(ROLES.map(r => [r, employees.filter(m => m.role === r).length]));
  const totalSalary = employees.reduce((sum, m) => sum + (m.salary || 0), 0);

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Employees</h1>
          <p className="text-[11px] text-gray-400 mt-0.5">{employees.length} members &middot; {activeCount} active</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchEmployees} className="gap-1.5 h-8 text-xs">
            <RefreshCw size={11} /> Refresh
          </Button>
          <Button size="sm" onClick={() => setIsAddOpen(true)} className="gap-1.5 h-8 text-xs">
            <Plus size={12} /> Add Employee
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total Staff', value: employees.length, icon: Users, bg: 'bg-green-100', color: 'text-green-600' },
          { label: 'Active', value: activeCount, icon: UserCheck, bg: 'bg-blue-100', color: 'text-blue-500' },
          { label: 'Inactive', value: employees.length - activeCount, icon: UserX, bg: 'bg-orange-100', color: 'text-orange-500' },
          { label: 'Monthly Payroll', value: `₹${totalSalary.toLocaleString('en-IN')}`, icon: ChefHat, bg: 'bg-purple-100', color: 'text-purple-500' },
        ].map(({ label, value, icon: Icon, bg, color }) => (
          <Card key={label} className="hover:border-[#d1d5db] transition-all">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] text-gray-400">{label}</span>
                <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center', bg)}>
                  <Icon size={14} className={color} />
                </div>
              </div>
              <p className="text-xl font-bold text-gray-900">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex gap-1.5 flex-wrap">
          <button onClick={() => setRoleFilter('all')}
            className={cn(
              'text-[11px] font-medium px-2.5 py-1 rounded-lg border transition-all',
              roleFilter === 'all' ? 'bg-green-50 text-green-700 border-green-200' : 'text-gray-400 border-[#e5e7e0] hover:border-gray-300'
            )}>
            All ({employees.length})
          </button>
          {ROLES.map(r => (
            <button key={r} onClick={() => setRoleFilter(r)}
              className={cn(
                'text-[11px] font-medium px-2.5 py-1 rounded-lg border transition-all capitalize',
                roleFilter === r ? 'bg-green-50 text-green-700 border-green-200' : 'text-gray-400 border-[#e5e7e0] hover:border-gray-300'
              )}>
              {r} ({roleCounts[r]})
            </button>
          ))}
        </div>
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input className="pl-8 w-48 h-8 text-xs" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-7 h-7 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Users size={32} className="text-gray-300 mx-auto mb-3" />
            <p className="text-gray-700 font-medium text-sm">No employees found</p>
            <p className="text-gray-400 text-xs mt-1">Add your first employee to get started</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Salary</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Login</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(m => {
                const avatar = AVATARS[m.name.charCodeAt(0) % AVATARS.length];
                return (
                  <TableRow key={m._id} className={!m.isActive ? 'opacity-50' : ''}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-gray-100 border border-[#e5e7e0] flex items-center justify-center text-base shrink-0">
                          {avatar}
                        </div>
                        <span className="text-sm font-semibold text-gray-900">{m.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={ROLE_BADGE[m.role] || 'muted'} className="capitalize text-[11px]">
                        {m.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-0.5">
                        <p className="text-xs text-gray-600 flex items-center gap-1"><Phone size={10} className="text-gray-400" />{m.phone}</p>
                        {m.email && <p className="text-xs text-gray-400 flex items-center gap-1"><Mail size={10} />{m.email}</p>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-gray-400">
                        {new Date(m.joinDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </span>
                    </TableCell>
                    <TableCell>
                      {m.salary > 0 ? (
                        <span className="text-sm font-bold text-green-600">₹{m.salary.toLocaleString('en-IN')}</span>
                      ) : (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className={cn('flex items-center gap-1.5 text-xs font-medium', m.isActive ? 'text-green-600' : 'text-gray-400')}>
                        {m.isActive ? <UserCheck size={12} /> : <UserX size={12} />}
                        {m.isActive ? 'Active' : 'Inactive'}
                      </div>
                    </TableCell>
                    <TableCell>
                      {m.userId ? (
                        <div className="flex items-center gap-1.5">
                          <Badge variant={m.userId.role === 'counter' ? 'info' : 'orange'} className="capitalize text-[10px]">
                            <Shield size={9} className="mr-0.5" />{m.userId.role}
                          </Badge>
                        </div>
                      ) : (
                        <span className="text-[11px] text-gray-300">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-0.5">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditMember(m)}>
                          <Pencil size={13} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      <AddEmployeeModal 
        isOpen={isAddOpen} 
        onClose={() => setIsAddOpen(false)} 
        onSuccess={() => { setIsAddOpen(false); fetchEmployees(); }} 
        employees={employees} 
      />

      <EditEmployeeModal 
        isOpen={!!editMember} 
        onClose={() => setEditMember(null)} 
        onSuccess={() => { setEditMember(null); fetchEmployees(); }} 
        employees={employees} 
        initialData={editMember} 
      />
    </div>
  );
}
