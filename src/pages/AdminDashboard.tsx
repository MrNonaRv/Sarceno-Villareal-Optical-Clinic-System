import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Shield, 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  Calendar, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Search, 
  RefreshCw, 
  Printer, 
  Phone, 
  User as UserIcon, 
  Check, 
  X, 
  ArrowLeft, 
  LogOut, 
  DollarSign, 
  Users, 
  Sliders, 
  FileText,
  AlertTriangle,
  ChevronRight,
  Plus,

  Archive,
  BarChart3,
  RotateCcw,
  FolderArchive,
  FileCheck
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { 
  getAppointments, 
  getUsers, 
  getServices, 
  updateAppointmentStatus, 
  rescheduleAppointment,
  archiveAppointment,
  restoreAppointment,
  archiveCompletedAppointments,
  archiveUser,
  restoreUser,
  seedServicesIfNeeded,
  subscribeToAppointments,
  DAILY_CAPACITY_LIMIT,
  getDateAvailability,
  STANDARD_TIME_SLOTS
} from '../lib/db';
import { Appointment, User, Service, AppointmentStatus } from '../types';
import { CalendarPicker } from '../components/CalendarPicker';
import { ReportsAndAnalytics } from '../components/ReportsAndAnalytics';


export function AdminDashboard() {
  const { user, isAdmin, login, loginWithGoogle, logout } = useAuth();
  const navigate = useNavigate();

  // Admin Auth Gate State
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isGoogleAuthenticating, setIsGoogleAuthenticating] = useState(false);

  // Admin Dashboard Data State
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [archivedAppointments, setArchivedAppointments] = useState<Appointment[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [activeTab, setActiveTab] = useState<'appointments' | 'reports' | 'schedule' | 'services' | 'patients' | 'archived'>('appointments');
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedCalendarTime, setSelectedCalendarTime] = useState('');
  const [filter, setFilter] = useState<'All' | AppointmentStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [appointmentToArchive, setAppointmentToArchive] = useState<Appointment | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);
  const [userToArchive, setUserToArchive] = useState<User | null>(null);
  const [isArchivingUser, setIsArchivingUser] = useState(false);
  const [archivedSearchQuery, setArchivedSearchQuery] = useState('');
  const [archivedFilter, setArchivedFilter] = useState<'All' | 'Completed' | 'Other' | 'Patients'>('All');
  const [reschedulingAppt, setReschedulingAppt] = useState<Appointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>('');
  const [rescheduleTime, setRescheduleTime] = useState<string>('');
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [showBatchArchiveModal, setShowBatchArchiveModal] = useState(false);
  const [isBatchArchiving, setIsBatchArchiving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };


  // If user is admin/staff, load data and subscribe to real-time updates
  useEffect(() => {
    if (isAdmin) {
      loadData();
      const unsubscribe = subscribeToAppointments((liveApts) => {
        setAppointments(liveApts.filter(a => !a.isArchived));
        setArchivedAppointments(liveApts.filter(a => !!a.isArchived));
      }, { includeArchived: true });
      return () => unsubscribe();
    }
  }, [isAdmin]);

  const loadData = async () => {
    setLoading(true);
    try {
      await seedServicesIfNeeded();
      const [allApts, usrs, svcs] = await Promise.all([
        getAppointments(true),
        getUsers(true),
        getServices()
      ]);
      setAppointments(allApts.filter(a => !a.isArchived));
      setArchivedAppointments(allApts.filter(a => !!a.isArchived));
      setUsers(usrs);
      setServices(svcs);
    } catch (err) {
      console.error("Failed to load admin data", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthenticating(true);
    setAuthError('');
    try {
      const success = await login(adminEmail, adminPassword);
      if (!success) {
        setAuthError('Invalid credentials. Please check your admin email and password.');
      }
    } catch (err: any) {
      setAuthError(err.message || 'An error occurred during authentication.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleGoogleAdminLogin = async () => {
    setIsGoogleAuthenticating(true);
    setAuthError('');
    try {
      const success = await loginWithGoogle();
      if (!success) {
        setAuthError('Google sign in failed.');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Google authentication error.');
    } finally {
      setIsGoogleAuthenticating(false);
    }
  };

  const fillAdminDemo = () => {
    setAdminEmail('staff@example.com');
    setAdminPassword('password123');
  };

  const fillPrimaryAdminDemo = () => {
    setAdminEmail('gazzingganapp@gmail.com');
    setAdminPassword('password123');
  };

  const handleAdminLogout = async () => {
    await logout();
  };

  const getPatient = (patientId: string) => {
    return users.find(u => u.id === patientId);
  };

  const getPatientName = (patientId: string) => {
    const p = getPatient(patientId);
    if (p && (p.firstName || p.lastName)) {
      return `${p.firstName} ${p.lastName}`.trim();
    }
    if (patientId.startsWith('usr_')) {
      const clean = patientId.replace(/^usr_/, '').replace(/_example_com$/, '').replace(/_/g, ' ');
      return clean.charAt(0).toUpperCase() + clean.slice(1);
    }
    return patientId || 'Valued Patient';
  };

  const getServiceName = (serviceId: string) => {
    return services.find(s => s.id === serviceId)?.name || 'General Optical Care';
  };

  const getServicePrice = (serviceId: string) => {
    return services.find(s => s.id === serviceId)?.price || 500;
  };

  const handleStatusChange = async (id: string, newStatus: AppointmentStatus) => {
    try {
      await updateAppointmentStatus(id, newStatus);
      setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: newStatus } : a));
      if (selectedAppointment && selectedAppointment.id === id) {
        setSelectedAppointment(prev => prev ? { ...prev, status: newStatus } : null);
      }
    } catch (err) {
      alert("Failed to update appointment status.");
    }
  };

  const initiateReschedule = (apt: Appointment) => {
    setReschedulingAppt(apt);
    setRescheduleDate(apt.date);
    setRescheduleTime(apt.time);
  };

  const handleRescheduleSubmit = async () => {
    if (!reschedulingAppt || !rescheduleDate || !rescheduleTime) return;
    setIsRescheduling(true);
    try {
      await rescheduleAppointment(reschedulingAppt.id, rescheduleDate, rescheduleTime);
      setAppointments(prev => prev.map(a => 
        a.id === reschedulingAppt.id 
          ? { ...a, date: rescheduleDate, time: rescheduleTime } 
          : a
      ));
      if (selectedAppointment && selectedAppointment.id === reschedulingAppt.id) {
        setSelectedAppointment(prev => prev ? { ...prev, date: rescheduleDate, time: rescheduleTime } : null);
      }
      showToast('Appointment rescheduled successfully.');
      setReschedulingAppt(null);
    } catch (err) {
      alert("Failed to reschedule appointment.");
    } finally {
      setIsRescheduling(false);
    }
  };

  const handleArchiveAppointment = async (apt: Appointment) => {
    setIsArchiving(true);
    try {
      await archiveAppointment(apt.id);
      setAppointments(prev => prev.filter(a => a.id !== apt.id));
      setArchivedAppointments(prev => [{ ...apt, isArchived: true }, ...prev.filter(a => a.id !== apt.id)]);
      if (selectedAppointment?.id === apt.id) {
        setSelectedAppointment(null);
      }
      setAppointmentToArchive(null);
      showToast(`Record ${apt.id} (${getPatientName(apt.patientId)}) safely moved to archives.`);
    } catch (err) {
      console.error("Failed to archive appointment", err);
      alert("Failed to archive appointment. Please try again.");
    } finally {
      setIsArchiving(false);
    }
  };

  const handleArchiveCompletedAppointment = handleArchiveAppointment;

  const handleRestoreAppointment = async (apt: Appointment) => {
    try {
      await restoreAppointment(apt.id);
      setArchivedAppointments(prev => prev.filter(a => a.id !== apt.id));
      setAppointments(prev => [{ ...apt, isArchived: false }, ...prev.filter(a => a.id !== apt.id)]);
      showToast(`Record ${apt.id} (${getPatientName(apt.patientId)}) restored to active schedule.`);
    } catch (err) {
      console.error("Failed to restore appointment", err);
      alert("Failed to restore appointment.");
    }
  };

  const handleArchiveUser = async (u: User) => {
    setIsArchivingUser(true);
    try {
      await archiveUser(u.id);
      setUsers(prev => prev.map(item => item.id === u.id ? { ...item, isArchived: true } : item));
      setUserToArchive(null);
      showToast(`Patient record for ${u.firstName} ${u.lastName} safely moved to archives.`);
    } catch (err) {
      console.error("Failed to archive user", err);
      alert("Failed to archive patient record.");
    } finally {
      setIsArchivingUser(false);
    }
  };

  const handleRestoreUser = async (u: User) => {
    try {
      await restoreUser(u.id);
      setUsers(prev => prev.map(item => item.id === u.id ? { ...item, isArchived: false } : item));
      showToast(`Patient record for ${u.firstName} ${u.lastName} restored to active directory.`);
    } catch (err) {
      console.error("Failed to restore user", err);
      alert("Failed to restore patient record.");
    }
  };

  const handleBatchArchiveCompleted = async () => {
    const completedList = appointments.filter(a => a.status === 'Completed');
    if (completedList.length === 0) return;

    setIsBatchArchiving(true);
    try {
      await archiveCompletedAppointments(completedList.map(a => a.id));
      setAppointments(prev => prev.filter(a => a.status !== 'Completed'));
      setArchivedAppointments(prev => [
        ...completedList.map(a => ({ ...a, isArchived: true })),
        ...prev
      ]);
      if (selectedAppointment && selectedAppointment.status === 'Completed') {
        setSelectedAppointment(null);
      }
      setShowBatchArchiveModal(false);
      showToast(`Successfully moved ${completedList.length} completed appointment record(s) to archives.`);
    } catch (err) {
      console.error("Failed to archive completed appointments", err);
      alert("Failed to archive completed appointments.");
    } finally {
      setIsBatchArchiving(false);
    }
  };

  // If user is NOT an admin/staff or not logged in, show the Admin Portal Gate
  if (!isAdmin) {
    return (
      <div className="min-h-[calc(100vh-64px)] bg-slate-900 flex items-center justify-center p-3 sm:p-4 py-8 sm:py-12">
        <div className="bg-slate-800 border border-slate-700 rounded-2xl sm:rounded-3xl shadow-2xl p-5 sm:p-8 w-full max-w-md text-white">
          <div className="text-center mb-6 sm:mb-8">
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
              <Shield size={26} className="sm:w-7 sm:h-7" />
            </div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-indigo-400 mb-1">
              Restricted Area
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Optical Clinic Admin</h2>
            <p className="text-xs text-slate-400 mt-1">
              Authorized personnel only. Access is monitored and logged.
            </p>
          </div>

          {user && !isAdmin && (
            <div className="mb-5 p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-300 flex items-start gap-2.5">
              <AlertTriangle size={18} className="shrink-0 text-amber-400 mt-0.5" />
              <div>
                You are currently signed in as a patient (<span className="font-semibold text-white">{user.email}</span>). 
                Please sign in with an administrator account or return to the client portal.
              </div>
            </div>
          )}

          {authError && (
            <div className="mb-5 p-3.5 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-xl text-xs font-medium">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="email" 
                  placeholder="admin@opticlinic.com" 
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/60 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-white text-base sm:text-sm transition-all"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Admin Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type={showAdminPassword ? "text" : "password"} 
                  placeholder="••••••••" 
                  required
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-900/60 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-white text-base sm:text-sm transition-all"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowAdminPassword(!showAdminPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 cursor-pointer"
                >
                  {showAdminPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isAuthenticating}
              className="w-full min-h-[44px] bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-xl transition-colors shadow-lg shadow-indigo-600/30 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer mt-2 active:scale-98"
            >
              {isAuthenticating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <Shield size={16} />
                  <span>Authenticate Admin Session</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-4">
            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-slate-700"></div>
              <span className="flex-shrink mx-3 text-[11px] text-slate-500 font-medium">OR</span>
              <div className="flex-grow border-t border-slate-700"></div>
            </div>
            <button
              type="button"
              onClick={handleGoogleAdminLogin}
              disabled={isGoogleAuthenticating}
              className="w-full min-h-[44px] mt-1 py-2.5 px-4 bg-slate-900/80 hover:bg-slate-900 border border-slate-700 rounded-xl text-slate-200 font-medium transition-colors flex items-center justify-center gap-2.5 text-xs cursor-pointer shadow-xs disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>{isGoogleAuthenticating ? 'Connecting...' : 'Sign In with Google Account'}</span>
            </button>
          </div>

          {/* Quick Demo Login Fill */}
          <div className="mt-5 pt-5 border-t border-slate-700/60">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 text-center mb-2.5">
              Admin Quick Demo Fill
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={fillAdminDemo}
                className="min-h-[38px] px-3 py-2 text-xs font-medium text-slate-300 bg-slate-700/50 hover:bg-slate-700 hover:text-white border border-slate-600/50 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Shield size={13} />
                <span>Staff Demo</span>
              </button>
              <button
                type="button"
                onClick={fillPrimaryAdminDemo}
                className="min-h-[38px] px-3 py-2 text-xs font-medium text-slate-300 bg-slate-700/50 hover:bg-slate-700 hover:text-white border border-slate-600/50 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Lock size={13} />
                <span>Super Admin</span>
              </button>
            </div>
          </div>

          <div className="mt-5 text-center">
            <Link 
              to="/" 
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors py-1"
            >
              <ArrowLeft size={14} />
              <span>Return to Client Home</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Calculate statistics
  const stats = {
    total: appointments.length,
    pending: appointments.filter(a => a.status === 'Pending').length,
    confirmed: appointments.filter(a => a.status === 'Confirmed').length,
    completed: appointments.filter(a => a.status === 'Completed').length,
    cancelled: appointments.filter(a => a.status === 'Cancelled').length,
    totalRevenue: appointments
      .filter(a => a.status === 'Confirmed' || a.status === 'Completed')
      .reduce((sum, a) => sum + getServicePrice(a.serviceId), 0),
    totalPatients: users.filter(u => u.role === 'patient' || !u.role).length,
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
    <div className="min-h-[calc(100vh-64px)] bg-slate-100 py-6 sm:py-8 px-3 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8">
        
        {/* Admin Header Bar */}
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xs border border-slate-200 p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-600 text-white uppercase tracking-wider flex items-center gap-1">
                <Shield size={12} />
                Admin Portal
              </span>
              <span className="text-xs text-slate-400 font-mono">
                /admin
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Sarceno-Villareal Optical Clinic Management
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Signed in: <span className="font-semibold text-slate-800">{user?.firstName || 'Admin'} {user?.lastName || ''}</span> <span className="hidden sm:inline">({user?.email})</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              onClick={loadData}
              className="min-h-[38px] p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer flex items-center justify-center"
              title="Refresh Data"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin text-indigo-600' : ''} />
            </button>
            <button
              onClick={() => window.print()}
              className="min-h-[38px] px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Printer size={15} />
              <span>Print</span>
            </button>
            <Link
              to="/"
              className="min-h-[38px] px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition-colors flex items-center gap-1"
            >
              <span>Client Site</span>
              <ChevronRight size={14} />
            </Link>
            <button
              onClick={handleAdminLogout}
              className="min-h-[38px] px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Stats Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          <StatBox 
            title="Total Bookings" 
            value={stats.total} 
            icon={<Calendar size={18} className="text-indigo-600" />} 
            onClick={() => { setActiveTab('appointments'); setFilter('All'); }}
            isActive={activeTab === 'appointments' && filter === 'All'}
          />
          <StatBox 
            title="Pending Queue" 
            value={stats.pending} 
            icon={<Clock size={18} className="text-amber-500" />} 
            onClick={() => { setActiveTab('appointments'); setFilter('Pending'); }}
            isActive={activeTab === 'appointments' && filter === 'Pending'}
          />
          <StatBox 
            title="Confirmed" 
            value={stats.confirmed} 
            icon={<CheckCircle size={18} className="text-emerald-500" />} 
            onClick={() => { setActiveTab('appointments'); setFilter('Confirmed'); }}
            isActive={activeTab === 'appointments' && filter === 'Confirmed'}
          />
          <StatBox 
            title="Completed" 
            value={stats.completed} 
            icon={<Check size={18} className="text-blue-500" />} 
            onClick={() => { setActiveTab('appointments'); setFilter('Completed'); }}
            isActive={activeTab === 'appointments' && filter === 'Completed'}
          />
          <button
            onClick={() => setActiveTab('reports')}
            className={`rounded-2xl shadow-xs border p-4 sm:p-5 flex flex-col justify-between h-24 sm:h-28 col-span-2 sm:col-span-1 text-left transition-all cursor-pointer ${
              activeTab === 'reports'
                ? 'bg-indigo-50 border-indigo-400 ring-2 ring-indigo-200'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-md'
            }`}
            title="View Weekly & Monthly Financial Reports"
          >
            <div className="flex justify-between items-start w-full">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Est. Revenue</span>
              <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
                <DollarSign size={16} />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900">
              ₱ {stats.totalRevenue.toLocaleString()}
            </div>
          </button>
        </div>

        {/* Tab Navigation - Horizontal Scroll on Phones */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none -mx-1 px-1">
          <button
            onClick={() => setActiveTab('appointments')}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === 'appointments'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <Calendar size={16} />
            <span>Appointments ({appointments.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === 'reports'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <BarChart3 size={16} />
            <span>Records & Reports</span>
          </button>
          <button
            onClick={() => setActiveTab('schedule')}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === 'schedule'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <Clock size={16} />
            <span>Capacity Calendar</span>
          </button>
          <button
            onClick={() => setActiveTab('services')}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === 'services'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <Sliders size={16} />
            <span>Services ({services.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('patients')}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === 'patients'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <Users size={16} />
            <span>Patients ({users.filter(u => !u.isArchived).length})</span>
          </button>
          <button
            onClick={() => setActiveTab('archived')}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === 'archived'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <Archive size={16} />
            <span>Archived Records ({archivedAppointments.length + users.filter(u => u.isArchived).length})</span>
          </button>
        </div>

        {/* TAB 1: Appointments Management */}
        {activeTab === 'appointments' && (
          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xs border border-slate-200 overflow-hidden">
            <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-center gap-2 sm:gap-3">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">Appointments Schedule</h2>
                <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-semibold">
                  {filteredAppointments.length}
                </span>
              </div>
              
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                <div className="relative flex-1">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search patient, ID, phone..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-base sm:text-sm bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all sm:w-64"
                  />
                </div>

                <select 
                  value={filter}
                  onChange={(e) => {
                    if (e.target.value === 'Archived') {
                      setActiveTab('archived');
                    } else {
                      setFilter(e.target.value as any);
                    }
                  }}
                  className="min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-700 cursor-pointer"
                >
                  <option value="All">All Active Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Archived">Archived Records ({archivedAppointments.length})</option>
                </select>

                {stats.completed > 0 && (
                  <button
                    onClick={() => setShowBatchArchiveModal(true)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    title="Safely move all completed records to archives to declutter the schedule"
                  >
                    <Archive size={15} />
                    <span>Archive All Completed ({stats.completed})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Mobile Card List (visible on small screens) */}
            <div className="block lg:hidden divide-y divide-slate-100">
              {loading ? (
                <div className="p-8 text-center text-slate-500">
                  <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                  Loading appointments...
                </div>
              ) : filteredAppointments.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-sm">
                  No appointments found matching your search.
                </div>
              ) : (
                filteredAppointments.map(apt => {
                  const patient = getPatient(apt.patientId);
                  return (
                    <div key={apt.id} className="p-4 space-y-3 bg-white hover:bg-slate-50/60 transition-colors">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                          {apt.id}
                        </span>
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          apt.status === 'Pending' ? 'bg-amber-100 text-amber-800' :
                          apt.status === 'Confirmed' ? 'bg-emerald-100 text-emerald-800' :
                          apt.status === 'Completed' ? 'bg-blue-100 text-blue-800' :
                          'bg-rose-100 text-rose-800'
                        }`}>
                          {apt.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase font-semibold">Patient</div>
                          <div className="font-bold text-slate-900 text-sm">{getPatientName(apt.patientId)}</div>
                          <div className="text-slate-500 text-[11px] truncate">{patient?.phone || patient?.email}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase font-semibold">Service</div>
                          <div className="font-semibold text-slate-800">{getServiceName(apt.serviceId)}</div>
                          <div className="text-indigo-600 font-bold">₱ {getServicePrice(apt.serviceId).toFixed(2)}</div>
                        </div>
                      </div>

                      {(() => {
                        const dateAvail = getDateAvailability(appointments, apt.date);
                        return (
                          <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold">{apt.date}</span>
                              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                dateAvail.isFullyBooked
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}>
                                {dateAvail.bookedCount}/{DAILY_CAPACITY_LIMIT} {dateAvail.isFullyBooked ? 'FULL' : 'booked'}
                              </span>
                            </div>
                            <span className="flex items-center gap-1 font-semibold text-indigo-700"><Clock size={13} /> {apt.time}</span>
                          </div>
                        );
                      })()}

                      {/* Action buttons on mobile */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {apt.status === 'Pending' && (
                          <button
                            onClick={() => handleStatusChange(apt.id, 'Confirmed')}
                            className="flex-1 min-h-[36px] py-1.5 px-3 rounded-lg bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Check size={14} /> Confirm
                          </button>
                        )}
                        {apt.status === 'Confirmed' && (
                          <button
                            onClick={() => handleStatusChange(apt.id, 'Completed')}
                            className="flex-1 min-h-[36px] py-1.5 px-3 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <CheckCircle size={14} /> Complete
                          </button>
                        )}
                        {apt.status === 'Completed' && (
                          <button
                            onClick={() => setAppointmentToArchive(apt)}
                            className="flex-1 min-h-[36px] py-1.5 px-3 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                            title="Archive Record"
                          >
                            <Archive size={14} /> Archive
                          </button>
                        )}
                        {apt.status === 'Cancelled' && (
                          <button
                            onClick={() => setAppointmentToArchive(apt)}
                            className="flex-1 min-h-[36px] py-1.5 px-3 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                            title="Archive Cancelled Record"
                          >
                            <Archive size={14} /> Archive
                          </button>
                        )}
                        {apt.status !== 'Cancelled' && apt.status !== 'Completed' && (
                          <button
                            onClick={() => initiateReschedule(apt)}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-amber-200 text-amber-600 font-semibold text-xs hover:bg-amber-50 cursor-pointer flex items-center gap-1"
                          >
                            <Calendar size={14} /> Reschedule
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedAppointment(apt)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-100 flex items-center gap-1 cursor-pointer ml-auto"
                        >
                          <Eye size={14} /> View
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider">
                    <th className="p-4 whitespace-nowrap">Reference ID</th>
                    <th className="p-4 whitespace-nowrap">Patient</th>
                    <th className="p-4 whitespace-nowrap">Service</th>
                    <th className="p-4 whitespace-nowrap">Date & Time</th>
                    <th className="p-4 whitespace-nowrap">Status</th>
                    <th className="p-4 whitespace-nowrap text-right">Quick Admin Actions</th>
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
                        <tr key={apt.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-4 font-mono font-bold text-xs text-indigo-600">
                            {apt.id}
                          </td>
                          <td className="p-4">
                            <div className="font-semibold text-slate-900">{getPatientName(apt.patientId)}</div>
                            <div className="text-xs text-slate-500">{patient?.phone || patient?.email}</div>
                          </td>
                          <td className="p-4 text-slate-700">
                            <div className="font-medium text-xs text-slate-800">{getServiceName(apt.serviceId)}</div>
                            <div className="text-[11px] text-slate-500">₱ {getServicePrice(apt.serviceId).toFixed(2)}</div>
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
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer text-xs font-bold flex items-center gap-1"
                                  title="Confirm Appointment"
                                >
                                  <Check size={14} />
                                  <span>Confirm</span>
                                </button>
                              )}
                              {apt.status === 'Confirmed' && (
                                <button
                                  onClick={() => handleStatusChange(apt.id, 'Completed')}
                                  className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white transition-colors cursor-pointer text-xs font-bold flex items-center gap-1"
                                  title="Mark as Completed"
                                >
                                  <CheckCircle size={14} />
                                  <span>Complete</span>
                                </button>
                              )}
                              {apt.status === 'Completed' && (
                                <button
                                  onClick={() => setAppointmentToArchive(apt)}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-600 hover:text-white border border-amber-200 transition-colors cursor-pointer text-xs font-bold flex items-center gap-1"
                                  title="Archive Record"
                                >
                                  <Archive size={14} />
                                  <span>Archive</span>
                                </button>
                              )}
                              {apt.status === 'Cancelled' && (
                                <button
                                  onClick={() => setAppointmentToArchive(apt)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-600 hover:text-white border border-slate-200 transition-colors cursor-pointer text-xs font-bold flex items-center gap-1"
                                  title="Archive Cancelled Record"
                                >
                                  <Archive size={14} />
                                  <span>Archive</span>
                                </button>
                              )}
                              {apt.status !== 'Cancelled' && apt.status !== 'Completed' && (
                                <button
                                  onClick={() => initiateReschedule(apt)}
                                  className="p-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-600 hover:text-white transition-colors cursor-pointer"
                                  title="Reschedule Appointment"
                                >
                                  <Calendar size={14} />
                                </button>
                              )}
                              <button
                                onClick={() => setSelectedAppointment(apt)}
                                className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
                                title="View Details / Print Slip"
                              >
                                <Eye size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: Records & Reports Analytics (Weekly & Monthly) */}
        {activeTab === 'reports' && (
          <ReportsAndAnalytics
            appointments={appointments.concat(archivedAppointments)}
            services={services}
            users={users}
            onSelectAppointment={setSelectedAppointment}
            onStatusChange={handleStatusChange}
          />
        )}

        {/* TAB 2: Clinic Capacity & Schedule Calendar */}
        {activeTab === 'schedule' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xs border border-slate-200 p-4 sm:p-6">
              <div className="mb-6">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Calendar className="text-indigo-600" size={20} />
                  Clinic Capacity Calendar
                </h2>
                <p className="text-xs text-slate-500">
                  Real-time visual capacity calendar enforcing the strict {DAILY_CAPACITY_LIMIT} clients/day limit
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Calendar View */}
                <div className="lg:col-span-7">
                  <CalendarPicker
                    selectedDate={selectedCalendarDate}
                    selectedTime={selectedCalendarTime}
                    onSelectDate={(d) => {
                      setSelectedCalendarDate(d);
                      setSelectedCalendarTime('');
                    }}
                    onSelectTime={(t) => setSelectedCalendarTime(t)}
                    appointments={appointments}
                  />
                </div>

                {/* Day Schedule Details */}
                <div className="lg:col-span-5 space-y-4">
                  {(() => {
                    const dayAvail = getDateAvailability(appointments, selectedCalendarDate);
                    const dayAppointments = appointments.filter(
                      a => a.date === selectedCalendarDate && a.status !== 'Cancelled'
                    );

                    return (
                      <div className="bg-slate-50/80 rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
                        <div className="border-b border-slate-200 pb-3">
                          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                            Daily Schedule Roster
                          </div>
                          <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
                            {new Date(`${selectedCalendarDate}T00:00:00`).toLocaleDateString('en-US', {
                              weekday: 'long',
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </div>
                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-600">Daily Capacity:</span>
                            <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                              dayAvail.isFullyBooked
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}>
                              {dayAvail.bookedCount} / {DAILY_CAPACITY_LIMIT} Clients Booked
                            </span>
                          </div>
                        </div>

                        {/* Appointments on this day */}
                        <div>
                          <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                            Booked Clients ({dayAppointments.length})
                          </div>
                          {dayAppointments.length === 0 ? (
                            <div className="p-4 bg-white rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
                              No active bookings on this date. All {DAILY_CAPACITY_LIMIT} slots are open.
                            </div>
                          ) : (
                            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                              {dayAppointments.map(apt => {
                                return (
                                  <div key={apt.id} className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-1.5">
                                    <div className="flex items-center justify-between">
                                      <span className="font-mono font-bold text-xs text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                                        {apt.time}
                                      </span>
                                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                        apt.status === 'Pending' ? 'bg-amber-100 text-amber-800' :
                                        apt.status === 'Confirmed' ? 'bg-emerald-100 text-emerald-800' :
                                        'bg-blue-100 text-blue-800'
                                      }`}>
                                        {apt.status}
                                      </span>
                                    </div>
                                    <div className="font-bold text-slate-900 text-xs">
                                      {getPatientName(apt.patientId)}
                                    </div>
                                    <div className="text-[11px] text-slate-500 flex items-center justify-between">
                                      <span>{getServiceName(apt.serviceId)}</span>
                                      <span className="font-bold text-slate-700">₱{getServicePrice(apt.serviceId).toFixed(2)}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 pt-1.5 border-t border-slate-100">
                                      {apt.status === 'Pending' && (
                                        <button
                                          onClick={() => handleStatusChange(apt.id, 'Confirmed')}
                                          className="text-[10px] font-bold px-2 py-1 bg-emerald-600 text-white rounded-md hover:bg-emerald-700 cursor-pointer"
                                        >
                                          Confirm
                                        </button>
                                      )}
                                      {apt.status === 'Confirmed' && (
                                        <button
                                          onClick={() => handleStatusChange(apt.id, 'Completed')}
                                          className="text-[10px] font-bold px-2 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 cursor-pointer"
                                        >
                                          Complete
                                        </button>
                                      )}
                                      {apt.status === 'Completed' && (
                                        <button
                                          onClick={() => setAppointmentToArchive(apt)}
                                          className="text-[10px] font-bold px-2 py-1 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white rounded-md border border-rose-200 cursor-pointer flex items-center gap-1"
                                          title="Archive Completed Record"
                                        >
                                          <Archive size={11} /> Archive
                                        </button>
                                      )}
                                      <button
                                        onClick={() => setSelectedAppointment(apt)}
                                        className="text-[10px] font-semibold px-2 py-1 bg-slate-100 text-slate-700 rounded-md hover:bg-slate-200 cursor-pointer ml-auto"
                                      >
                                        View Slip
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Open Time Slots summary */}
                        <div>
                          <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                            Available Open Slots ({dayAvail.remainingSlots})
                          </div>
                          {dayAvail.isFullyBooked ? (
                            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold text-center">
                              No slots remaining for this date. Daily limit of {DAILY_CAPACITY_LIMIT} reached.
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {STANDARD_TIME_SLOTS.map(slot => {
                                const isTaken = dayAvail.bookedSlots.includes(slot);
                                if (isTaken) return null;
                                return (
                                  <span 
                                    key={slot}
                                    className="text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-1 rounded-md"
                                  >
                                    {slot}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Optical Services */}
        {activeTab === 'services' && (
          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xs border border-slate-200 p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">Clinic Optical Services</h2>
                <p className="text-xs text-slate-500">List of services offered by Sarceno-Villareal Optical Clinic</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {services.map((svc) => (
                <div key={svc.id} className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:shadow-sm transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-slate-900 text-sm sm:text-base">{svc.name}</h3>
                      <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                        ₱ {svc.price.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mb-4">{svc.description}</p>
                  </div>
                  <div className="flex items-center justify-end text-xs text-slate-500 border-t border-slate-200 pt-3">
                    
                    <span className="font-mono text-slate-400 text-[11px]">ID: {svc.id}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: Patients Directory */}
        {activeTab === 'patients' && (() => {
          const activeUsers = users.filter(u => !u.isArchived);
          return (
            <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xs border border-slate-200 overflow-hidden">
              <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">Registered Patients</h2>
                  <p className="text-xs text-slate-500">Active clinic patient accounts ({activeUsers.length})</p>
                </div>
                {users.some(u => u.isArchived) && (
                  <button
                    onClick={() => { setActiveTab('archived'); setArchivedFilter('Patients'); }}
                    className="text-xs font-bold text-slate-700 hover:text-indigo-600 bg-slate-50 hover:bg-indigo-50 border border-slate-200 px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Archive size={14} />
                    <span>View Archived Patients ({users.filter(u => u.isArchived).length})</span>
                  </button>
                )}
              </div>

              {/* Mobile Patient Cards */}
              <div className="block lg:hidden divide-y divide-slate-100">
                {activeUsers.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-sm">
                    No active patients found.
                  </div>
                ) : (
                  activeUsers.map(u => {
                    const patientApts = appointments.concat(archivedAppointments).filter(a => a.patientId === u.id);
                    return (
                      <div key={u.id} className="p-4 space-y-2 bg-white">
                        <div className="flex items-center justify-between">
                          <div className="font-bold text-slate-900 text-sm">{u.firstName} {u.lastName}</div>
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700">
                            {patientApts.length} apt{patientApts.length !== 1 ? 's' : ''}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 space-y-1">
                          <div><span className="text-slate-400">Email:</span> {u.email}</div>
                          <div><span className="text-slate-400">Phone:</span> {u.phone || 'N/A'}</div>
                          <div><span className="text-slate-400">Address:</span> {u.address || 'N/A'}</div>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <span className="text-[11px] text-slate-400">DOB: {u.dob || 'N/A'}</span>
                          <button
                            onClick={() => setUserToArchive(u)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:text-amber-800 hover:bg-amber-50 hover:border-amber-200 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                            title="Archive Patient Record"
                          >
                            <Archive size={12} />
                            <span>Archive</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Desktop Patient Table */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider">
                      <th className="p-4">Patient Name</th>
                      <th className="p-4">Email</th>
                      <th className="p-4">Contact Phone</th>
                      <th className="p-4">Address</th>
                      <th className="p-4">Date of Birth</th>
                      <th className="p-4 text-center">Total Appointments</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-slate-100">
                    {activeUsers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-12 text-center text-slate-500">
                          No active patients found.
                        </td>
                      </tr>
                    ) : (
                      activeUsers.map(u => {
                        const patientApts = appointments.concat(archivedAppointments).filter(a => a.patientId === u.id);
                        return (
                          <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                            <td className="p-4 font-semibold text-slate-900">
                              {u.firstName} {u.lastName}
                            </td>
                            <td className="p-4 text-slate-600 text-xs">{u.email}</td>
                            <td className="p-4 text-slate-600 text-xs">{u.phone || 'N/A'}</td>
                            <td className="p-4 text-slate-600 text-xs">{u.address || 'N/A'}</td>
                            <td className="p-4 text-slate-600 text-xs">{u.dob || 'N/A'}</td>
                            <td className="p-4 text-center">
                              <span className="px-2 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                                {patientApts.length}
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() => setUserToArchive(u)}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-amber-800 hover:bg-amber-50 hover:border-amber-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                title="Archive Patient Record"
                              >
                                <Archive size={13} />
                                <span>Archive</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {/* TAB 4: Dedicated Archived Records View */}
        {activeTab === 'archived' && (() => {
          const archivedUsersList = users.filter(u => !!u.isArchived);
          
          const filteredArchivedApts = archivedAppointments.filter(apt => {
            if (archivedFilter === 'Completed' && apt.status !== 'Completed') return false;
            if (archivedFilter === 'Other' && apt.status === 'Completed') return false;
            
            if (archivedSearchQuery.trim()) {
              const q = archivedSearchQuery.toLowerCase();
              const p = getPatient(apt.patientId);
              const pName = getPatientName(apt.patientId).toLowerCase();
              const sName = getServiceName(apt.serviceId).toLowerCase();
              return (
                apt.id.toLowerCase().includes(q) ||
                pName.includes(q) ||
                sName.includes(q) ||
                apt.date.includes(q) ||
                (p?.phone && p.phone.toLowerCase().includes(q)) ||
                (p?.email && p.email.toLowerCase().includes(q)) ||
                (apt.additionalNotes && apt.additionalNotes.toLowerCase().includes(q))
              );
            }
            return true;
          });

          const filteredArchivedUsers = archivedUsersList.filter(u => {
            if (archivedSearchQuery.trim()) {
              const q = archivedSearchQuery.toLowerCase();
              return (
                `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                (u.phone && u.phone.toLowerCase().includes(q))
              );
            }
            return true;
          });

          return (
            <div className="space-y-6">
              {/* Compliance Header Banner */}
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl sm:rounded-3xl p-5 sm:p-7 text-white shadow-sm border border-slate-800">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-800/60">
                      <Shield size={13} />
                      <span>Data Retention Compliance Guaranteed</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-white">Archived Records & Historical Treatments</h2>
                    <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                      All completed treatments, past appointment records, and archived patient files are permanently stored here. Under clinical compliance guidelines, historical health records are never hard-deleted.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                    <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-3 sm:p-4 text-center min-w-[100px]">
                      <div className="text-xl sm:text-2xl font-black text-white">
                        {archivedAppointments.length}
                      </div>
                      <div className="text-[10px] sm:text-xs text-slate-300 font-medium uppercase tracking-wider">
                        Archived Apt(s)
                      </div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-3 sm:p-4 text-center min-w-[100px]">
                      <div className="text-xl sm:text-2xl font-black text-emerald-400">
                        {archivedAppointments.filter(a => a.status === 'Completed').length}
                      </div>
                      <div className="text-[10px] sm:text-xs text-slate-300 font-medium uppercase tracking-wider">
                        Past Treatments
                      </div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-3 sm:p-4 text-center min-w-[100px]">
                      <div className="text-xl sm:text-2xl font-black text-amber-300">
                        {archivedUsersList.length}
                      </div>
                      <div className="text-[10px] sm:text-xs text-slate-300 font-medium uppercase tracking-wider">
                        Archived Patients
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Main Archive Table Card */}
              <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xs border border-slate-200 overflow-hidden">
                {/* Filter and Search Bar */}
                <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
                  {/* Pills Filter */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
                    <button
                      onClick={() => setArchivedFilter('All')}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        archivedFilter === 'All'
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      All Archive ({archivedAppointments.length + archivedUsersList.length})
                    </button>
                    <button
                      onClick={() => setArchivedFilter('Completed')}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        archivedFilter === 'Completed'
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Completed Treatments ({archivedAppointments.filter(a => a.status === 'Completed').length})
                    </button>
                    <button
                      onClick={() => setArchivedFilter('Other')}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        archivedFilter === 'Other'
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Other Appointments ({archivedAppointments.filter(a => a.status !== 'Completed').length})
                    </button>
                    <button
                      onClick={() => setArchivedFilter('Patients')}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        archivedFilter === 'Patients'
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Archived Patients ({archivedUsersList.length})
                    </button>
                  </div>

                  {/* Search Input */}
                  <div className="relative w-full md:w-72">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search archive..."
                      value={archivedSearchQuery}
                      onChange={(e) => setArchivedSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-base sm:text-sm bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                {/* Section A: Archived Patients (when filter is 'Patients') */}
                {archivedFilter === 'Patients' ? (
                  <div>
                    {/* Mobile Archived Patients */}
                    <div className="block lg:hidden divide-y divide-slate-100">
                      {filteredArchivedUsers.length === 0 ? (
                        <div className="p-8 text-center text-slate-500 text-sm">
                          No archived patient records found.
                        </div>
                      ) : (
                        filteredArchivedUsers.map(u => {
                          const patientApts = appointments.concat(archivedAppointments).filter(a => a.patientId === u.id);
                          return (
                            <div key={u.id} className="p-4 space-y-2 bg-white">
                              <div className="flex items-center justify-between">
                                <div className="font-bold text-slate-900 text-sm">{u.firstName} {u.lastName}</div>
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                  Archived Patient
                                </span>
                              </div>
                              <div className="text-xs text-slate-600 space-y-1">
                                <div><span className="text-slate-400">Email:</span> {u.email}</div>
                                <div><span className="text-slate-400">Phone:</span> {u.phone || 'N/A'}</div>
                                <div><span className="text-slate-400">Total Treatments:</span> {patientApts.length} records preserved</div>
                              </div>
                              <div className="pt-2 border-t border-slate-100 flex justify-end">
                                <button
                                  onClick={() => handleRestoreUser(u)}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <RotateCcw size={12} />
                                  <span>Restore to Active Directory</span>
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Desktop Archived Patients */}
                    <div className="hidden lg:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider">
                            <th className="p-4">Patient Name</th>
                            <th className="p-4">Email</th>
                            <th className="p-4">Phone</th>
                            <th className="p-4">Address</th>
                            <th className="p-4 text-center">Preserved Treatments</th>
                            <th className="p-4">Compliance Status</th>
                            <th className="p-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="text-sm divide-y divide-slate-100">
                          {filteredArchivedUsers.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="p-12 text-center text-slate-500">
                                No archived patient records found.
                              </td>
                            </tr>
                          ) : (
                            filteredArchivedUsers.map(u => {
                              const patientApts = appointments.concat(archivedAppointments).filter(a => a.patientId === u.id);
                              return (
                                <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                                  <td className="p-4 font-semibold text-slate-900">
                                    {u.firstName} {u.lastName}
                                  </td>
                                  <td className="p-4 text-slate-600 text-xs">{u.email}</td>
                                  <td className="p-4 text-slate-600 text-xs">{u.phone || 'N/A'}</td>
                                  <td className="p-4 text-slate-600 text-xs">{u.address || 'N/A'}</td>
                                  <td className="p-4 text-center">
                                    <span className="px-2 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                                      {patientApts.length} preserved
                                    </span>
                                  </td>
                                  <td className="p-4">
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                      <FileCheck size={12} /> Retained in Archive
                                    </span>
                                  </td>
                                  <td className="p-4 text-right">
                                    <button
                                      onClick={() => handleRestoreUser(u)}
                                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white border border-emerald-200 transition-colors cursor-pointer text-xs font-bold inline-flex items-center gap-1"
                                      title="Restore to Active Patients"
                                    >
                                      <RotateCcw size={13} />
                                      <span>Restore</span>
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div>
                    {/* Mobile Archived Appointments List */}
                    <div className="block lg:hidden divide-y divide-slate-100">
                      {filteredArchivedApts.length === 0 ? (
                        <div className="p-8 text-center text-slate-500 text-sm">
                          No archived appointments found.
                        </div>
                      ) : (
                        filteredArchivedApts.map(apt => {
                          const patient = getPatient(apt.patientId);
                          return (
                            <div key={apt.id} className="p-4 space-y-3 bg-white">
                              <div className="flex items-center justify-between">
                                <span className="font-mono font-bold text-xs text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                                  {apt.id}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    apt.status === 'Completed' ? 'bg-blue-100 text-blue-800' :
                                    apt.status === 'Cancelled' ? 'bg-rose-100 text-rose-800' :
                                    'bg-slate-100 text-slate-800'
                                  }`}>
                                    {apt.status}
                                  </span>
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900 text-white">
                                    Archived
                                  </span>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div>
                                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Patient</div>
                                  <div className="font-bold text-slate-900 text-sm">{getPatientName(apt.patientId)}</div>
                                  <div className="text-slate-500 text-[11px] truncate">{patient?.phone || patient?.email}</div>
                                </div>
                                <div>
                                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Service</div>
                                  <div className="font-semibold text-slate-800">{getServiceName(apt.serviceId)}</div>
                                  <div className="text-indigo-600 font-bold">₱ {getServicePrice(apt.serviceId).toFixed(2)}</div>
                                </div>
                              </div>

                              <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl">
                                <span className="font-semibold">{apt.date}</span>
                                <span className="flex items-center gap-1 font-semibold text-slate-700"><Clock size={13} /> {apt.time}</span>
                              </div>

                              {apt.additionalNotes && (
                                <div className="text-xs text-slate-600 bg-slate-50/80 p-2 rounded-lg border border-slate-100">
                                  <span className="font-semibold text-slate-500">Notes:</span> {apt.additionalNotes}
                                </div>
                              )}

                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  onClick={() => setSelectedAppointment(apt)}
                                  className="flex-1 min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-100 flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Eye size={14} /> View Slip
                                </button>
                                <button
                                  onClick={() => handleRestoreAppointment(apt)}
                                  className="flex-1 min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                                  title="Restore appointment back to active dashboard"
                                >
                                  <RotateCcw size={14} /> Restore
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Desktop Archived Appointments Table */}
                    <div className="hidden lg:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider">
                            <th className="p-4 whitespace-nowrap">Reference ID</th>
                            <th className="p-4 whitespace-nowrap">Patient</th>
                            <th className="p-4 whitespace-nowrap">Service</th>
                            <th className="p-4 whitespace-nowrap">Treatment Date</th>
                            <th className="p-4 whitespace-nowrap">Original Status</th>
                            <th className="p-4 whitespace-nowrap">Retention State</th>
                            <th className="p-4 whitespace-nowrap text-right">Archive Actions</th>
                          </tr>
                        </thead>
                        <tbody className="text-sm divide-y divide-slate-100">
                          {filteredArchivedApts.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="p-12 text-center text-slate-500">
                                No archived appointments found matching your search.
                              </td>
                            </tr>
                          ) : (
                            filteredArchivedApts.map(apt => {
                              const patient = getPatient(apt.patientId);
                              return (
                                <tr key={apt.id} className="hover:bg-slate-50 transition-colors">
                                  <td className="p-4 font-mono font-bold text-xs text-slate-700">
                                    {apt.id}
                                  </td>
                                  <td className="p-4">
                                    <div className="font-semibold text-slate-900">{getPatientName(apt.patientId)}</div>
                                    <div className="text-xs text-slate-500">{patient?.phone || patient?.email}</div>
                                  </td>
                                  <td className="p-4 text-slate-700">
                                    <div className="font-medium text-xs text-slate-800">{getServiceName(apt.serviceId)}</div>
                                    <div className="text-[11px] text-slate-500">₱ {getServicePrice(apt.serviceId).toFixed(2)}</div>
                                  </td>
                                  <td className="p-4 text-slate-700">
                                    <div className="font-semibold text-slate-900">{apt.date}</div>
                                    <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><Clock size={12}/> {apt.time}</div>
                                  </td>
                                  <td className="p-4">
                                    <span className={`inline-flex text-xs font-semibold px-2.5 py-1 rounded-md ${
                                      apt.status === 'Completed' ? 'bg-blue-100 text-blue-800' :
                                      apt.status === 'Cancelled' ? 'bg-rose-100 text-rose-800' :
                                      'bg-slate-100 text-slate-800'
                                    }`}>
                                      {apt.status}
                                    </span>
                                  </td>
                                  <td className="p-4">
                                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-md bg-slate-900 text-white">
                                      <Shield size={12} className="text-emerald-400" /> Preserved
                                    </span>
                                  </td>
                                  <td className="p-4 text-right">
                                    <div className="flex items-center justify-end gap-1.5">
                                      <button
                                        onClick={() => setSelectedAppointment(apt)}
                                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer text-xs font-semibold inline-flex items-center gap-1"
                                        title="View Record / Print Slip"
                                      >
                                        <Eye size={13} />
                                        <span>View Slip</span>
                                      </button>
                                      <button
                                        onClick={() => handleRestoreAppointment(apt)}
                                        className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white border border-emerald-200 transition-colors cursor-pointer text-xs font-bold inline-flex items-center gap-1"
                                        title="Restore record to active schedule"
                                      >
                                        <RotateCcw size={13} />
                                        <span>Restore</span>
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Appointment Details & Slip Modal */}
        {selectedAppointment && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
            <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl max-w-lg w-full p-5 sm:p-8 relative my-auto">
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
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900">Official Appointment Slip</h3>
                <p className="text-xs text-slate-500">Poblacion, Tabuc, Mambusao, Capiz</p>
              </div>

              <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 space-y-3 border border-slate-200 mb-5 text-xs sm:text-sm">
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500 font-medium">Reference ID:</span>
                  <span className="font-mono font-bold text-indigo-700">{selectedAppointment.id}</span>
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
                        <span className="text-slate-900 truncate max-w-[200px]">{patient?.email || 'N/A'}</span>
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
                    <p className="text-xs text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200">
                      {selectedAppointment.additionalNotes}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                {!selectedAppointment.isArchived && (selectedAppointment.status === 'Completed' || selectedAppointment.status === 'Cancelled') && (
                  <button
                    onClick={() => {
                      const apt = selectedAppointment;
                      setSelectedAppointment(null);
                      setAppointmentToArchive(apt);
                    }}
                    className="w-full min-h-[44px] py-2.5 px-3 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Archive size={16} />
                    <span>Archive Record to Storage</span>
                  </button>
                )}
                {selectedAppointment.isArchived && (
                  <button
                    onClick={() => {
                      handleRestoreAppointment(selectedAppointment);
                      setSelectedAppointment(null);
                    }}
                    className="w-full min-h-[44px] py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw size={16} />
                    <span>Restore Record to Active Schedule</span>
                  </button>
                )}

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
          </div>
        )}

        {/* Reschedule Appointment Modal */}
        {reschedulingAppt && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
            <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl max-w-md w-full p-5 sm:p-6 relative my-auto border border-slate-100">
              <div className="flex justify-between items-center mb-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200">
                    <Calendar size={22} />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900">Reschedule Booking</h3>
                    <p className="text-xs text-slate-500">Ref: {reschedulingAppt.id}</p>
                  </div>
                </div>
                <button
                  onClick={() => setReschedulingAppt(null)}
                  className="p-2 bg-slate-50 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <CalendarPicker
                    selectedDate={rescheduleDate}
                    selectedTime={rescheduleTime}
                    onSelectDate={setRescheduleDate}
                    onSelectTime={setRescheduleTime}
                    appointments={appointments}
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setReschedulingAppt(null)}
                  className="flex-1 min-h-[44px] py-2 border border-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-50 transition-colors cursor-pointer text-sm"
                  disabled={isRescheduling}
                >
                  Cancel
                </button>
                <button
                  onClick={handleRescheduleSubmit}
                  disabled={isRescheduling || !rescheduleDate || !rescheduleTime}
                  className="flex-1 min-h-[44px] py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors cursor-pointer text-sm disabled:opacity-70 flex justify-center items-center gap-2"
                >
                  {isRescheduling ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Saving...
                    </>
                  ) : (
                    'Confirm Reschedule'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Archive Single Record Confirmation Modal */}
        {appointmentToArchive && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
            <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl max-w-md w-full p-5 sm:p-6 relative my-auto border border-slate-100">
              <div className="flex items-center gap-3.5 mb-4">
                <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 border border-amber-200">
                  <Archive size={22} />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">Archive Record</h3>
                  <p className="text-xs text-slate-500">Safely move to compliance retention repository</p>
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2 mb-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Reference ID:</span>
                  <span className="font-mono font-bold text-slate-900">{appointmentToArchive.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Patient:</span>
                  <span className="font-bold text-slate-900">{getPatientName(appointmentToArchive.patientId)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Service:</span>
                  <span className="font-semibold text-slate-800">{getServiceName(appointmentToArchive.serviceId)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Scheduled Date:</span>
                  <span className="font-semibold text-slate-800">{appointmentToArchive.date} at {appointmentToArchive.time}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 mt-2">
                  <span className="text-slate-500 font-medium">Status:</span>
                  <span className="font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">{appointmentToArchive.status}</span>
                </div>
              </div>

              <p className="text-xs text-slate-600 mb-5 leading-relaxed">
                Are you sure you want to archive this appointment? The record will remain fully preserved and accessible in the Archived Records tab in strict compliance with medical data retention regulations.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isArchiving}
                  onClick={() => setAppointmentToArchive(null)}
                  className="min-h-[44px] px-4 py-2.5 border border-slate-200 text-slate-700 font-semibold rounded-xl text-xs sm:text-sm hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isArchiving}
                  onClick={() => handleArchiveAppointment(appointmentToArchive)}
                  className="min-h-[44px] px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs sm:text-sm transition-colors shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isArchiving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Archiving...</span>
                    </>
                  ) : (
                    <>
                      <Archive size={16} />
                      <span>Archive Record</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Clear All Completed Records Batch Confirmation Modal */}
        {showBatchArchiveModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
            <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl max-w-md w-full p-5 sm:p-6 relative my-auto border border-slate-100">
              <div className="flex items-center gap-3.5 mb-4">
                <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 border border-amber-200">
                  <Archive size={22} />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">Archive All Completed Records</h3>
                  <p className="text-xs text-slate-500">Safely declutter active schedule view</p>
                </div>
              </div>

              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 mb-4">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900 mb-1">
                  <Shield size={15} className="text-amber-700 shrink-0" />
                  <span>Batch Record Archiving</span>
                </div>
                <p className="text-xs text-amber-800 leading-relaxed">
                  You are about to archive <span className="font-extrabold text-amber-950">{stats.completed}</span> completed appointment record(s).
                </p>
              </div>

              <p className="text-xs text-slate-600 mb-5 leading-relaxed">
                This will move finished tasks to the Archived Records repository. They will remain permanently accessible in the Dedicated Archive View and in patient consultation histories.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isBatchArchiving}
                  onClick={() => setShowBatchArchiveModal(false)}
                  className="min-h-[44px] px-4 py-2.5 border border-slate-200 text-slate-700 font-semibold rounded-xl text-xs sm:text-sm hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isBatchArchiving}
                  onClick={handleBatchArchiveCompleted}
                  className="min-h-[44px] px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs sm:text-sm transition-colors shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isBatchArchiving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Archiving...</span>
                    </>
                  ) : (
                    <>
                      <Archive size={16} />
                      <span>Archive {stats.completed} Records</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Archive Patient Record Confirmation Modal */}
        {userToArchive && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
            <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl max-w-md w-full p-5 sm:p-6 relative my-auto border border-slate-100">
              <div className="flex items-center gap-3.5 mb-4">
                <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 border border-amber-200">
                  <Archive size={22} />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">Archive Patient Record</h3>
                  <p className="text-xs text-slate-500">Compliance retention for patient history</p>
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2 mb-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Patient:</span>
                  <span className="font-bold text-slate-900">{userToArchive.firstName} {userToArchive.lastName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Email:</span>
                  <span className="font-semibold text-slate-800">{userToArchive.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Phone:</span>
                  <span className="font-semibold text-slate-800">{userToArchive.phone || 'N/A'}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 mt-2">
                  <span className="text-slate-500 font-medium">Preserved Treatment Records:</span>
                  <span className="font-bold text-indigo-700">
                    {appointments.concat(archivedAppointments).filter(a => a.patientId === userToArchive.id).length} record(s)
                  </span>
                </div>
              </div>

              <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-100 mb-4 text-xs text-indigo-900 leading-relaxed flex items-start gap-2">
                <Shield size={16} className="text-indigo-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Data Retention Compliance:</strong> This patient will be archived instead of deleted. Their contact information and complete historical treatment logs remain permanently preserved in the Archived Records tab.
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isArchivingUser}
                  onClick={() => setUserToArchive(null)}
                  className="min-h-[44px] px-4 py-2.5 border border-slate-200 text-slate-700 font-semibold rounded-xl text-xs sm:text-sm hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isArchivingUser}
                  onClick={() => handleArchiveUser(userToArchive)}
                  className="min-h-[44px] px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs sm:text-sm transition-colors shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isArchivingUser ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Archiving...</span>
                    </>
                  ) : (
                    <>
                      <Archive size={16} />
                      <span>Archive Patient</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Global Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-3 text-xs sm:text-sm">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></div>
            <span className="font-medium">{toastMessage}</span>
            <button 
              onClick={() => setToastMessage(null)} 
              className="text-slate-400 hover:text-white ml-2 p-1 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

function StatBox({ 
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
      className={`rounded-2xl shadow-sm border p-5 flex flex-col justify-between h-28 text-left transition-all cursor-pointer ${
        isActive 
          ? 'bg-indigo-50 border-indigo-400 ring-2 ring-indigo-200' 
          : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-md'
      }`}
    >
      <div className="flex justify-between items-start w-full">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{title}</span>
        <div className="p-1.5 bg-slate-50 rounded-lg border border-slate-100">{icon}</div>
      </div>
      <div className="text-2xl font-black text-slate-900">{value}</div>
    </button>
  );
}
