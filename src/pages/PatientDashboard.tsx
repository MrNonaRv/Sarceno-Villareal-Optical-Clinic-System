import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Calendar, 
  Clock, 
  Phone, 
  User as UserIcon, 
  Plus, 
  Copy, 
  Check, 
  Printer, 
  RefreshCw, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  TrendingUp, 
  DollarSign, 
  CheckCircle2,
  CalendarRange
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { 
  getAppointmentsByPatient, 
  getServices, 
  updateAppointmentStatus, 
  subscribeToPatientAppointments 
} from '../lib/db';
import { Appointment, Service, AppointmentStatus } from '../types';
import { getWeeklyRange, getMonthlyRange, isDateInRange } from '../lib/reportingUtils';
import { addWeeks, subWeeks, addMonths, subMonths } from 'date-fns';

export function PatientDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'All' | AppointmentStatus>('All');
  const [timeframeMode, setTimeframeMode] = useState<'all' | 'weekly' | 'monthly'>('all');
  const [anchorDate, setAnchorDate] = useState<Date>(new Date());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  const activeRange = useMemo(() => {
    if (timeframeMode === 'weekly') {
      return getWeeklyRange(anchorDate);
    }
    if (timeframeMode === 'monthly') {
      return getMonthlyRange(anchorDate);
    }
    return null;
  }, [timeframeMode, anchorDate]);

  const handlePrevTimeframe = () => {
    if (timeframeMode === 'weekly') {
      setAnchorDate(prev => subWeeks(prev, 1));
    } else if (timeframeMode === 'monthly') {
      setAnchorDate(prev => subMonths(prev, 1));
    }
  };

  const handleNextTimeframe = () => {
    if (timeframeMode === 'weekly') {
      setAnchorDate(prev => addWeeks(prev, 1));
    } else if (timeframeMode === 'monthly') {
      setAnchorDate(prev => addMonths(prev, 1));
    }
  };

  const handleTodayTimeframe = () => {
    setAnchorDate(new Date());
  };

  const loadData = async () => {
    if (!user || user.role !== 'patient') {
      navigate('/login');
      return;
    }
    setLoading(true);
    try {
      const [apts, svcs] = await Promise.all([
        getAppointmentsByPatient(user.id),
        getServices()
      ]);
      setAppointments(apts);
      setServices(svcs);
    } catch (err) {
      console.error("Failed to load patient dashboard", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role === 'patient') {
      loadData();
      const unsubscribe = subscribeToPatientAppointments(user.id, (liveApts) => {
        setAppointments(liveApts);
      });
      return () => unsubscribe();
    } else if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  const getService = (id: string) => {
    return services.find(s => s.id === id);
  };

  const getServiceName = (id: string) => {
    return services.find(s => s.id === id)?.name || 'Optical Care Service';
  };

  const handleCopyId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCancel = async (id: string) => {
    if (window.confirm('Are you sure you want to cancel this appointment?')) {
      try {
        await updateAppointmentStatus(id, 'Cancelled');
        setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'Cancelled' } : a));
        if (selectedAppointment && selectedAppointment.id === id) {
          setSelectedAppointment(prev => prev ? { ...prev, status: 'Cancelled' } : null);
        }
      } catch (err) {
        alert("Failed to cancel appointment.");
      }
    }
  };

  // Filter by timeframe first
  const timeframeFilteredAppointments = useMemo(() => {
    if (!activeRange) return appointments;
    return appointments.filter(apt => isDateInRange(apt.date, activeRange.start, activeRange.end));
  }, [appointments, activeRange]);

  // Calculate metrics for current timeframe
  const timeframeStats = useMemo(() => {
    let totalSpent = 0;
    let completedCount = 0;
    
    timeframeFilteredAppointments.forEach(apt => {
      const svc = services.find(s => s.id === apt.serviceId);
      const price = svc?.price || 0;
      if (apt.status === 'Completed' || apt.status === 'Confirmed') {
        totalSpent += price;
      }
      if (apt.status === 'Completed') {
        completedCount++;
      }
    });

    return {
      total: timeframeFilteredAppointments.length,
      completed: completedCount,
      totalSpent
    };
  }, [timeframeFilteredAppointments, services]);

  const filteredAppointments = timeframeFilteredAppointments.filter(a => {
    if (filter === 'All') return true;
    return a.status === filter;
  });

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-50 py-6 sm:py-10 px-3 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-1 tracking-tight">My Appointments</h1>
            <p className="text-xs sm:text-sm text-slate-500">View, track, and manage your scheduled optical clinic visits</p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={loadData}
              className="min-h-[42px] p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors shadow-xs cursor-pointer flex items-center justify-center"
              title="Refresh appointments"
            >
              <RefreshCw size={18} className={loading ? 'animate-spin text-indigo-600' : ''} />
            </button>
            <button
              onClick={() => navigate('/booking')}
              className="flex-1 sm:flex-none min-h-[42px] px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer active:scale-98"
            >
              <Plus size={18} />
              <span>Book Appointment</span>
            </button>
          </div>
        </div>

        {/* Timeframe View Switcher & Period Navigation */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Timeframe View</span>
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-fit">
                <button
                  onClick={() => setTimeframeMode('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    timeframeMode === 'all'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Time
                </button>
                <button
                  onClick={() => setTimeframeMode('weekly')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    timeframeMode === 'weekly'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <CalendarRange size={13} />
                  <span>Weekly View</span>
                </button>
                <button
                  onClick={() => setTimeframeMode('monthly')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    timeframeMode === 'monthly'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Calendar size={13} />
                  <span>Monthly View</span>
                </button>
              </div>
            </div>

            {timeframeMode !== 'all' && activeRange && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrevTimeframe}
                  className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                  title="Previous Period"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={handleTodayTimeframe}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Current
                </button>
                <button
                  onClick={handleNextTimeframe}
                  className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                  title="Next Period"
                >
                  <ChevronRight size={16} />
                </button>
                <span className="text-xs font-bold text-indigo-900 bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-xl">
                  {activeRange.label}
                </span>
              </div>
            )}
          </div>

          {/* Quick Metrics Bar for Selected Timeframe */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-3 border-t border-slate-100">
            <div className="bg-slate-50/80 rounded-xl p-2.5 sm:p-3">
              <span className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider block">Visits in Period</span>
              <span className="text-base sm:text-xl font-black text-slate-900">{timeframeStats.total}</span>
            </div>
            <div className="bg-slate-50/80 rounded-xl p-2.5 sm:p-3">
              <span className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider block">Completed</span>
              <span className="text-base sm:text-xl font-black text-emerald-600">{timeframeStats.completed}</span>
            </div>
            <div className="bg-slate-50/80 rounded-xl p-2.5 sm:p-3">
              <span className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider block">Estimated Total</span>
              <span className="text-base sm:text-xl font-black text-indigo-600">₱ {timeframeStats.totalSpent.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Filter Tabs - Horizontal Scroll on Phones */}
        <div className="flex overflow-x-auto gap-2 pb-2 mb-6 scrollbar-none -mx-1 px-1">
          {(['All', 'Pending', 'Confirmed', 'Completed', 'Cancelled'] as const).map(tab => {
            const count = tab === 'All' 
              ? timeframeFilteredAppointments.length 
              : timeframeFilteredAppointments.filter(a => a.status === tab).length;
            const isActive = filter === tab;
            return (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 shrink-0 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
                }`}
              >
                <span>{tab}</span>
                <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded-full ${
                  isActive ? 'bg-indigo-700 text-white' : 'bg-slate-100 text-slate-600'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-10 sm:p-12 text-center border border-slate-200">
            <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-500 text-sm">Loading your appointments...</p>
          </div>
        ) : filteredAppointments.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-8 sm:p-12 text-center">
            <Calendar size={42} className="mx-auto text-slate-300 mb-3 sm:mb-4" />
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-2">
              {filter === 'All' ? 'No appointments yet' : `No ${filter.toLowerCase()} appointments`}
            </h3>
            <p className="text-slate-500 text-xs sm:text-sm mb-6 max-w-md mx-auto">
              {filter === 'All' 
                ? "You haven't scheduled any eye care appointments yet. Book an appointment today for clearer vision."
                : `You currently do not have any appointments in the ${filter} status.`}
            </p>
            <button 
              onClick={() => navigate('/booking')}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors inline-flex items-center gap-2 cursor-pointer shadow-xs"
            >
              <Plus size={18} />
              <span>Book New Appointment</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAppointments.map(apt => {
              const svc = getService(apt.serviceId);
              return (
                <div key={apt.id} className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden hover:border-slate-300 transition-all">
                  <div className="px-4 sm:px-6 py-3.5 border-b border-slate-100 flex flex-wrap justify-between items-center gap-2 bg-slate-50/70">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <h3 className="font-bold text-xs sm:text-sm text-slate-900 flex items-center gap-1.5">
                        <span className="font-mono text-indigo-700">{apt.id}</span>
                        <button
                          onClick={() => handleCopyId(apt.id)}
                          className="text-slate-400 hover:text-indigo-600 p-1 rounded-md transition-colors cursor-pointer"
                          title="Copy Appointment ID"
                        >
                          {copiedId === apt.id ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                        </button>
                      </h3>
                      <span className={`text-[11px] sm:text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        apt.status === 'Pending' ? 'bg-amber-100 text-amber-800' :
                        apt.status === 'Confirmed' ? 'bg-emerald-100 text-emerald-800' :
                        apt.status === 'Completed' ? 'bg-blue-100 text-blue-800' :
                        'bg-rose-100 text-rose-800'
                      }`}>
                        {apt.status}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-indigo-600">
                      {svc ? `₱${svc.price.toFixed(2)}` : ''}
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                    <div className="space-y-3">
                      <div className="flex gap-3">
                        <Calendar size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Date & Time</div>
                          <div className="font-semibold text-slate-900 text-sm">{apt.date} at {apt.time}</div>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <Clock size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Service</div>
                          <div className="font-semibold text-slate-900 text-sm">{getServiceName(apt.serviceId)}</div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex gap-3">
                        <UserIcon size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Patient Name</div>
                          <div className="font-semibold text-slate-900 text-sm">{user?.firstName} {user?.lastName}</div>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <Phone size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Contact Phone</div>
                          <div className="font-semibold text-slate-900 text-sm">{user?.phone || 'Not provided'}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {apt.additionalNotes && (
                    <div className="px-4 sm:px-6 pb-4">
                      <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-600 border border-slate-100">
                        <span className="font-semibold text-slate-700">Notes: </span>
                        {apt.additionalNotes}
                      </div>
                    </div>
                  )}
                  
                  <div className="px-4 sm:px-6 py-3 bg-slate-50/80 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2">
                      {apt.status !== 'Cancelled' && apt.status !== 'Completed' && (
                        <button 
                          onClick={() => handleCancel(apt.id)}
                          className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                        >
                          Cancel Appointment
                        </button>
                      )}
                      {apt.status === 'Cancelled' && (
                        <button
                          onClick={() => navigate(`/booking?serviceId=${apt.serviceId}`)}
                          className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 border border-indigo-200 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <Plus size={14} /> Rebook Service
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        onClick={() => setSelectedAppointment(apt)}
                        className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors shadow-2xs cursor-pointer flex items-center gap-1.5"
                      >
                        <Printer size={14} />
                        <span>View Slip</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Appointment Slip Modal */}
        {selectedAppointment && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
            <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl max-w-md w-full p-5 sm:p-8 relative my-auto">
              <button
                onClick={() => setSelectedAppointment(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>

              <div className="text-center mb-5">
                <div className="text-[11px] font-bold text-indigo-600 uppercase tracking-widest mb-1">
                  Sarceno-Villareal Optical Clinic
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900">Appointment Slip</h3>
                <p className="text-xs text-slate-500">Poblacion, Tabuc, Mambusao, Capiz</p>
              </div>

              <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 space-y-3 border border-slate-200 mb-5 text-xs sm:text-sm">
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Reference:</span>
                  <span className="font-mono font-bold text-indigo-700">{selectedAppointment.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status:</span>
                  <span className="font-semibold text-slate-900">{selectedAppointment.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Patient:</span>
                  <span className="font-semibold text-slate-900">{user?.firstName} {user?.lastName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Service:</span>
                  <span className="font-semibold text-slate-900">{getServiceName(selectedAppointment.serviceId)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Schedule:</span>
                  <span className="font-semibold text-slate-900">{selectedAppointment.date} at {selectedAppointment.time}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2">
                  <span className="text-slate-500">Contact Phone:</span>
                  <span className="font-semibold text-slate-900">{user?.phone || 'N/A'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => window.print()}
                  className="min-h-[44px] py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <Printer size={16} />
                  <span>Print Slip</span>
                </button>
                <button
                  onClick={() => setSelectedAppointment(null)}
                  className="min-h-[44px] py-2.5 border border-slate-200 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center"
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
