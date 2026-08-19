import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, CheckCircle, XCircle, Search, RefreshCw, Printer, Eye, Phone, Mail, User as UserIcon, Check, X, FileText } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { 
  getAppointments, 
  getUsers, 
  getServices, 
  updateAppointmentStatus, 
  seedServicesIfNeeded,
  subscribeToAppointments,
  getDateAvailability,
  DAILY_CAPACITY_LIMIT
} from '../lib/db';
import { Appointment, User, Service, AppointmentStatus } from '../types';

export function StaffDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [filter, setFilter] = useState<'All' | AppointmentStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'staff') {
      navigate('/login');
      return;
    }
    loadData();
    const unsubscribe = subscribeToAppointments((liveApts) => {
      setAppointments(liveApts);
    });
    return () => unsubscribe();
  }, [user, navigate]);

  const loadData = async () => {
    setLoading(true);
    try {
      await seedServicesIfNeeded();
      const [apts, usrs, svcs] = await Promise.all([
        getAppointments(),
        getUsers(),
        getServices()
      ]);
      setAppointments(apts);
      setUsers(usrs);
      setServices(svcs);
    } catch (err) {
      console.error("Failed to load data", err);
    } finally {
      setLoading(false);
    }
  };

  const getPatient = (patientId: string) => {
    return users.find(u => u.id === patientId);
  };

  const getPatientName = (patientId: string) => {
    const p = getPatient(patientId);
    return p ? `${p.firstName} ${p.lastName}` : 'Unknown Patient';
  };

  const getServiceName = (serviceId: string) => {
    return services.find(s => s.id === serviceId)?.name || 'General Optical Care';
  };

  const getService = (serviceId: string) => {
    return services.find(s => s.id === serviceId);
  };

  const handleStatusChange = async (id: string, newStatus: AppointmentStatus) => {
    try {
      await updateAppointmentStatus(id, newStatus);
      setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: newStatus } : a));
      if (selectedAppointment && selectedAppointment.id === id) {
        setSelectedAppointment(prev => prev ? { ...prev, status: newStatus } : null);
      }
    } catch (err) {
      alert("Failed to update status.");
    }
  };

  const stats = {
    total: appointments.length,
    pending: appointments.filter(a => a.status === 'Pending').length,
    confirmed: appointments.filter(a => a.status === 'Confirmed').length,
    completed: appointments.filter(a => a.status === 'Completed').length,
  };

  const filteredAppointments = appointments.filter(a => {
    const matchesFilter = filter === 'All' || a.status === filter;
    if (!matchesFilter) return false;

    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    const patient = getPatient(a.patientId);
    const patientName = patient ? `${patient.firstName} ${patient.lastName}`.toLowerCase() : '';
    const email = patient?.email.toLowerCase() || '';
    const phone = patient?.phone.toLowerCase() || '';
    const serviceName = getServiceName(a.serviceId).toLowerCase();
    const aptId = a.id.toLowerCase();

    return patientName.includes(query) || email.includes(query) || phone.includes(query) || serviceName.includes(query) || aptId.includes(query);
  });

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-1">Staff Dashboard</h1>
            <p className="text-slate-500">Manage clinic schedule, patient visits, and status updates</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={loadData}
              className="p-2.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
              title="Refresh data"
            >
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors shadow-sm flex items-center gap-2 cursor-pointer"
            >
              <Printer size={18} />
              <span>Print Roster</span>
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard 
            title="Total Appointments" 
            value={stats.total} 
            icon={<Calendar size={20} className="text-indigo-600" />} 
            onClick={() => setFilter('All')}
            isActive={filter === 'All'}
          />
          <StatCard 
            title="Pending Approval" 
            value={stats.pending} 
            icon={<Clock size={20} className="text-amber-500" />} 
            onClick={() => setFilter('Pending')}
            isActive={filter === 'Pending'}
          />
          <StatCard 
            title="Confirmed" 
            value={stats.confirmed} 
            icon={<CheckCircle size={20} className="text-emerald-500" />} 
            onClick={() => setFilter('Confirmed')}
            isActive={filter === 'Confirmed'}
          />
          <StatCard 
            title="Completed" 
            value={stats.completed} 
            icon={<CheckCircle size={20} className="text-blue-500" />} 
            onClick={() => setFilter('Completed')}
            isActive={filter === 'Completed'}
          />
        </div>

        {/* Appointments Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold text-slate-900">Appointments Schedule</h2>
              <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full font-semibold">
                {filteredAppointments.length} record{filteredAppointments.length !== 1 ? 's' : ''}
              </span>
            </div>
            
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search patient, ID, phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all w-full sm:w-64"
                />
              </div>

              <select 
                value={filter}
                onChange={(e) => setFilter(e.target.value as any)}
                className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-700 cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="p-4 whitespace-nowrap">Reference ID</th>
                  <th className="p-4 whitespace-nowrap">Patient</th>
                  <th className="p-4 whitespace-nowrap">Service</th>
                  <th className="p-4 whitespace-nowrap">Date & Time</th>
                  <th className="p-4 whitespace-nowrap">Status</th>
                  <th className="p-4 whitespace-nowrap text-right">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="p-12 text-center text-slate-500">
                      <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                      Loading appointments...
                    </td>
                  </tr>
                ) : filteredAppointments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-12 text-center text-slate-500">
                      No appointments found matching your search and filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredAppointments.map(apt => {
                    const patient = getPatient(apt.patientId);
                    return (
                      <tr key={apt.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="p-4 font-mono font-bold text-xs text-indigo-600">
                          {apt.id}
                        </td>
                        <td className="p-4">
                          <div className="font-semibold text-slate-900">{getPatientName(apt.patientId)}</div>
                          <div className="text-xs text-slate-500">{patient?.phone || patient?.email}</div>
                        </td>
                        <td className="p-4 text-slate-700">
                          <div className="font-medium text-xs text-slate-800">{getServiceName(apt.serviceId)}</div>
                        </td>
                        <td className="p-4 text-slate-700">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900">{apt.date}</span>
                            {(() => {
                              const dateAvail = getDateAvailability(appointments, apt.date);
                              return (
                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                  dateAvail.isFullyBooked
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}>
                                  {dateAvail.bookedCount}/{DAILY_CAPACITY_LIMIT} {dateAvail.isFullyBooked ? 'FULL' : 'booked'}
                                </span>
                              );
                            })()}
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><Clock size={12}/> {apt.time}</div>
                        </td>
                        <td className="p-4">
                           <span className={`inline-flex text-xs font-semibold px-2.5 py-1 rounded-md ${
                              apt.status === 'Pending' ? 'bg-amber-100 text-amber-800' :
                              apt.status === 'Confirmed' ? 'bg-emerald-100 text-emerald-800' :
                              apt.status === 'Completed' ? 'bg-blue-100 text-blue-800' :
                              'bg-rose-100 text-rose-800'
                            }`}>
                              {apt.status}
                            </span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {apt.status === 'Pending' && (
                              <button
                                onClick={() => handleStatusChange(apt.id, 'Confirmed')}
                                className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
                                title="Confirm Appointment"
                              >
                                <Check size={16} />
                              </button>
                            )}
                            {apt.status === 'Confirmed' && (
                              <button
                                onClick={() => handleStatusChange(apt.id, 'Completed')}
                                className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-colors cursor-pointer"
                                title="Mark as Completed"
                              >
                                <CheckCircle size={16} />
                              </button>
                            )}
                            {apt.status !== 'Cancelled' && (
                              <button
                                onClick={() => handleStatusChange(apt.id, 'Cancelled')}
                                className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                                title="Cancel Appointment"
                              >
                                <X size={16} />
                              </button>
                            )}
                            <button
                              onClick={() => setSelectedAppointment(apt)}
                              className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
                              title="View Details"
                            >
                              <Eye size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Appointment Details & Slip Modal */}
        {selectedAppointment && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 sm:p-8 relative">
              <button
                onClick={() => setSelectedAppointment(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>

              <div className="text-center mb-6">
                <div className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-1">
                  Sarceno-Villareal Optical Clinic
                </div>
                <h3 className="text-2xl font-bold text-slate-900">Appointment Record</h3>
                <p className="text-xs text-slate-500">Poblacion, Tabuc, Mambusao, Capiz</p>
              </div>

              <div className="bg-slate-50 rounded-xl p-5 space-y-3 border border-slate-200 mb-6 text-sm">
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500 font-medium">Reference ID:</span>
                  <span className="font-mono font-bold text-indigo-600">{selectedAppointment.id}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Status:</span>
                  <select
                    value={selectedAppointment.status}
                    onChange={(e) => handleStatusChange(selectedAppointment.id, e.target.value as AppointmentStatus)}
                    className="text-xs font-semibold px-2 py-1 rounded-md border border-slate-200 bg-white shadow-xs focus:outline-none"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Patient:</span>
                  <span className="font-semibold text-slate-900">{getPatientName(selectedAppointment.patientId)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Service:</span>
                  <span className="font-semibold text-slate-900">{getServiceName(selectedAppointment.serviceId)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Date & Time:</span>
                  <span className="font-semibold text-slate-900">{selectedAppointment.date} at {selectedAppointment.time}</span>
                </div>
                {(() => {
                  const patient = getPatient(selectedAppointment.patientId);
                  return (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500 font-medium">Email:</span>
                        <span className="text-slate-900">{patient?.email || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500 font-medium">Phone:</span>
                        <span className="text-slate-900">{patient?.phone || 'N/A'}</span>
                      </div>
                    </>
                  );
                })()}
                {selectedAppointment.additionalNotes && (
                  <div className="pt-2 border-t border-slate-200">
                    <span className="text-slate-500 font-medium block mb-1">Patient Notes:</span>
                    <p className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200">
                      {selectedAppointment.additionalNotes}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => window.print()}
                  className="flex-1 py-2.5 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <Printer size={16} />
                  <span>Print Slip</span>
                </button>
                <button
                  onClick={() => setSelectedAppointment(null)}
                  className="px-4 py-2.5 border border-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ 
  title, 
  value, 
  icon, 
  onClick, 
  isActive 
}: { 
  title: string; 
  value: number; 
  icon: React.ReactNode; 
  onClick: () => void; 
  isActive: boolean; 
}) {
  return (
    <button 
      onClick={onClick}
      className={`rounded-2xl shadow-sm border p-6 flex flex-col justify-between h-32 text-left transition-all cursor-pointer ${
        isActive 
          ? 'bg-indigo-50/60 border-indigo-300 ring-2 ring-indigo-200' 
          : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-md'
      }`}
    >
      <div className="flex justify-between items-start w-full">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</h3>
        <div className="p-2 bg-white rounded-lg shadow-xs border border-slate-100">{icon}</div>
      </div>
      <div className="text-3xl font-bold text-slate-900">{value}</div>
    </button>
  );
}
