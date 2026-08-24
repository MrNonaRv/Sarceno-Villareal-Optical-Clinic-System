import React, { useState, useMemo } from 'react';
import { 
  BarChart3, 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  Download, 
  Printer, 
  TrendingUp, 
  DollarSign, 
  CheckCircle, 
  Clock, 
  Users, 
  FileText, 
  Filter, 
  Search, 
  Eye, 
  Percent, 
  CalendarRange, 
  Activity, 
  Check, 
  X, 
  AlertCircle,
  Sparkles,
  ArrowUpRight
} from 'lucide-react';
import { Appointment, Service, User, AppointmentStatus } from '../types';
import { 
  TimeframeMode, 
  aggregateReportData, 
  shiftTimeframe, 
  exportReportToCSV, 
  downloadCSV,
  AggregatedReportData 
} from '../lib/reportingUtils';

interface ReportsAndAnalyticsProps {
  appointments: Appointment[];
  services: Service[];
  users: User[];
  onSelectAppointment?: (apt: Appointment) => void;
  onStatusChange?: (id: string, newStatus: AppointmentStatus) => void;
}

export function ReportsAndAnalytics({
  appointments,
  services,
  users,
  onSelectAppointment,
  onStatusChange
}: ReportsAndAnalyticsProps) {
  const [timeframeMode, setTimeframeMode] = useState<TimeframeMode>('weekly');
  const [anchorDate, setAnchorDate] = useState<Date>(new Date());
  const [statusFilter, setStatusFilter] = useState<'All' | AppointmentStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDayFilter, setSelectedDayFilter] = useState<string | null>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);

  // Compute aggregated report data
  const reportData = useMemo(() => {
    return aggregateReportData(appointments, services, users, timeframeMode, anchorDate);
  }, [appointments, services, users, timeframeMode, anchorDate]);

  const handlePrev = () => {
    setSelectedDayFilter(null);
    setAnchorDate(prev => shiftTimeframe(prev, timeframeMode, 'prev'));
  };

  const handleNext = () => {
    setSelectedDayFilter(null);
    setAnchorDate(prev => shiftTimeframe(prev, timeframeMode, 'next'));
  };

  const handleCurrent = () => {
    setSelectedDayFilter(null);
    setAnchorDate(new Date());
  };

  const handleCustomDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      setSelectedDayFilter(null);
      setAnchorDate(new Date(`${e.target.value}T00:00:00`));
    }
  };

  const handleExportCSV = () => {
    const csv = exportReportToCSV(reportData, services, users);
    const dateStr = reportData.range.startStr;
    const filename = `OpticalClinic_${timeframeMode}_report_${dateStr}.csv`;
    downloadCSV(csv, filename);
  };

  const getPatient = (id: string) => users.find(u => u.id === id);
  const getServiceName = (id: string) => services.find(s => s.id === id)?.name || 'Optical Care';
  const getServicePrice = (id: string) => services.find(s => s.id === id)?.price || 500;

  // Filter the report's appointment list based on search and status
  const displayedAppointments = useMemo(() => {
    return reportData.filteredAppointments.filter(apt => {
      // Day filter if clicked on trend bar
      if (selectedDayFilter && apt.date !== selectedDayFilter) {
        return false;
      }

      // Status filter
      if (statusFilter !== 'All' && apt.status !== statusFilter) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const patient = getPatient(apt.patientId);
        const name = patient ? `${patient.firstName} ${patient.lastName}`.toLowerCase() : '';
        const email = patient?.email.toLowerCase() || '';
        const phone = patient?.phone.toLowerCase() || '';
        const service = getServiceName(apt.serviceId).toLowerCase();
        const id = apt.id.toLowerCase();

        return name.includes(q) || email.includes(q) || phone.includes(q) || service.includes(q) || id.includes(q);
      }

      return true;
    });
  }, [reportData.filteredAppointments, selectedDayFilter, statusFilter, searchQuery]);

  // Max count for chart scaling
  const maxTrendCount = useMemo(() => {
    const maxDaily = Math.max(...reportData.dailyTrends.map(d => d.total), 1);
    return Math.max(maxDaily, 5);
  }, [reportData.dailyTrends]);

  return (
    <div className="space-y-6">
      
      {/* 1. Header Toolbar & Timeframe Mode Toggle */}
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xs border border-slate-200 p-4 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Title & Mode Switcher */}
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 uppercase tracking-wider flex items-center gap-1.5">
                <BarChart3 size={13} />
                Records & Reporting Module
              </span>
              <span className="text-xs text-slate-400 font-medium">
                Real-Time Aggregations
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              {timeframeMode === 'weekly' ? 'Weekly Performance & Records' : 'Monthly Financial & Audit Report'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated analytics, appointment trends, and transaction history filtered by timeframe
            </p>
          </div>

          {/* Timeframe Mode Switcher (Weekly vs Monthly) */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="bg-slate-100 p-1 rounded-xl flex items-center border border-slate-200/80">
              <button
                type="button"
                onClick={() => {
                  setTimeframeMode('weekly');
                  setSelectedDayFilter(null);
                }}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  timeframeMode === 'weekly'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <CalendarRange size={14} />
                <span>Weekly View</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimeframeMode('monthly');
                  setSelectedDayFilter(null);
                }}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  timeframeMode === 'monthly'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Calendar size={14} />
                <span>Monthly View</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPrintModal(true)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                title="Print Formal Report Statement"
              >
                <Printer size={15} />
                <span className="hidden sm:inline">Print Statement</span>
              </button>
              <button
                type="button"
                onClick={handleExportCSV}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 transition-colors text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                title="Export transactions to CSV spreadsheet"
              >
                <Download size={15} />
                <span className="hidden sm:inline">Export CSV</span>
              </button>
            </div>

          </div>
        </div>

        {/* Date Navigator Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          {/* Previous / Next buttons & Current Period Label */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl p-0.5">
              <button
                type="button"
                onClick={handlePrev}
                className="p-1.5 hover:bg-white text-slate-600 hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
                title={timeframeMode === 'weekly' ? 'Previous Week' : 'Previous Month'}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={handleCurrent}
                className="px-2.5 py-1 text-xs font-bold text-indigo-700 hover:bg-white rounded-lg transition-colors cursor-pointer"
              >
                {timeframeMode === 'weekly' ? 'Current Week' : 'Current Month'}
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="p-1.5 hover:bg-white text-slate-600 hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
                title={timeframeMode === 'weekly' ? 'Next Week' : 'Next Month'}
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="flex items-center gap-2 bg-indigo-50/60 border border-indigo-100 px-3 py-1.5 rounded-xl">
              <Calendar className="text-indigo-600 shrink-0" size={15} />
              <div>
                <div className="text-xs sm:text-sm font-extrabold text-indigo-950">
                  {reportData.range.label}
                </div>
                <div className="text-[10px] font-semibold text-indigo-600">
                  {reportData.range.subLabel}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Date Jump Input */}
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="hidden md:inline">Jump to Date:</span>
            <input
              type="date"
              value={reportData.range.startStr}
              onChange={handleCustomDateChange}
              className="min-h-[36px] px-2.5 py-1 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            />
          </div>

        </div>

      </div>

      {/* 2. Executive KPI Aggregation Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        
        {/* Total Bookings in Timeframe */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {timeframeMode === 'weekly' ? 'Weekly Volume' : 'Monthly Volume'}
            </span>
            <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg border border-indigo-100">
              <CalendarRange size={16} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-slate-900">
              {reportData.totalAppointments}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                {reportData.completedCount} done
              </span>
              <span className="font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                {reportData.confirmedCount} active
              </span>
              {reportData.pendingCount > 0 && (
                <span className="font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                  {reportData.pendingCount} pend
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Realized & Total Revenue */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {timeframeMode === 'weekly' ? 'Weekly Revenue' : 'Monthly Revenue'}
            </span>
            <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100">
              <DollarSign size={16} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-slate-900">
              ₱ {reportData.totalRevenue.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 flex items-center justify-between">
              <span>Realized: <strong className="text-slate-800">₱{reportData.realizedRevenue.toLocaleString()}</strong></span>
              {reportData.projectedPendingRevenue > 0 && (
                <span className="text-amber-600 font-medium">+₱{reportData.projectedPendingRevenue.toLocaleString()} pend</span>
              )}
            </div>
          </div>
        </div>

        {/* Completion Rate */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Completion Rate
            </span>
            <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg border border-blue-100">
              <CheckCircle size={16} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-slate-900">
              {reportData.completionRate}%
            </div>
            <div className="mt-1">
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="bg-blue-600 h-full rounded-full transition-all"
                  style={{ width: `${Math.min(reportData.completionRate, 100)}%` }}
                ></div>
              </div>
              <div className="text-[11px] text-slate-500 mt-1 flex justify-between">
                <span>{reportData.completedCount} of {reportData.totalAppointments - reportData.cancelledCount} active</span>
                <span>{reportData.cancelledCount} cancelled</span>
              </div>
            </div>
          </div>
        </div>

        {/* Unique Patients & Avg Ticket */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Patients & Avg Fee
            </span>
            <div className="p-1.5 bg-violet-50 text-violet-600 rounded-lg border border-violet-100">
              <Users size={16} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-slate-900">
              {reportData.uniquePatientsCount} <span className="text-sm font-medium text-slate-500">patients</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Avg. Ticket: <strong className="text-slate-800">₱{reportData.averageRevenuePerBooking.toFixed(0)}</strong> / visit
            </div>
          </div>
        </div>

      </div>

      {/* 3. Visual Analytics Section: Trends & Service Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Col: Timeline Activity Histogram / Trend */}
        <div className="lg:col-span-7 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="text-indigo-600" size={18} />
                  <span>{timeframeMode === 'weekly' ? 'Daily Booking Distribution (Mon - Sun)' : 'Monthly Activity Timeline'}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  {timeframeMode === 'weekly' 
                    ? 'Click any day column to filter transaction ledger below'
                    : 'Aggregated volume and revenue trajectory across the month'}
                </p>
              </div>

              {selectedDayFilter && (
                <button
                  type="button"
                  onClick={() => setSelectedDayFilter(null)}
                  className="text-xs font-semibold px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition-colors flex items-center gap-1 self-start sm:self-auto cursor-pointer"
                >
                  <X size={12} /> Clear Day Filter ({selectedDayFilter})
                </button>
              )}
            </div>

            {/* Visual Histogram Chart */}
            <div className="pt-4 pb-2">
              <div className="grid grid-flow-col auto-cols-fr gap-2 sm:gap-3 items-end min-h-[160px] sm:min-h-[180px] border-b border-slate-200 pb-3">
                {reportData.dailyTrends.map(day => {
                  const heightPercent = maxTrendCount > 0 ? (day.total / maxTrendCount) * 100 : 0;
                  const isSelected = selectedDayFilter === day.dateStr;
                  const hasData = day.total > 0;

                  return (
                    <div 
                      key={day.dateStr}
                      onClick={() => {
                        if (hasData) {
                          setSelectedDayFilter(isSelected ? null : day.dateStr);
                        }
                      }}
                      className={`flex flex-col items-center justify-end h-full group cursor-pointer transition-all ${
                        hasData ? 'hover:opacity-90' : 'opacity-60 cursor-default'
                      }`}
                    >
                      {/* Tooltip on hover / value count */}
                      <div className="text-[10px] font-bold text-slate-700 mb-1">
                        {day.total > 0 ? day.total : ''}
                      </div>

                      {/* Bar Pillar */}
                      <div className="w-full max-w-[40px] bg-slate-100 rounded-t-lg overflow-hidden flex flex-col justify-end h-[120px] relative">
                        {hasData ? (
                          <div 
                            className={`w-full rounded-t-md transition-all flex flex-col justify-end ${
                              isSelected ? 'ring-2 ring-indigo-500' : ''
                            }`}
                            style={{ height: `${Math.max(heightPercent, 12)}%` }}
                          >
                            {/* Stacked breakdown segments */}
                            {day.completed > 0 && (
                              <div 
                                style={{ height: `${(day.completed / day.total) * 100}%` }} 
                                className="bg-emerald-500 w-full"
                                title={`${day.completed} Completed`}
                              />
                            )}
                            {day.confirmed > 0 && (
                              <div 
                                style={{ height: `${(day.confirmed / day.total) * 100}%` }} 
                                className="bg-blue-500 w-full"
                                title={`${day.confirmed} Confirmed`}
                              />
                            )}
                            {day.pending > 0 && (
                              <div 
                                style={{ height: `${(day.pending / day.total) * 100}%` }} 
                                className="bg-amber-400 w-full"
                                title={`${day.pending} Pending`}
                              />
                            )}
                            {day.cancelled > 0 && (
                              <div 
                                style={{ height: `${(day.cancelled / day.total) * 100}%` }} 
                                className="bg-rose-400 w-full"
                                title={`${day.cancelled} Cancelled`}
                              />
                            )}
                          </div>
                        ) : (
                          <div className="w-full h-1 bg-slate-200 rounded-full" />
                        )}
                      </div>

                      {/* Day Label */}
                      <div className={`text-center mt-2 text-[11px] font-semibold transition-colors ${
                        isSelected 
                          ? 'text-indigo-600 font-extrabold' 
                          : 'text-slate-600'
                      }`}>
                        <div className="truncate">{day.shortDay}</div>
                        <div className="text-[10px] text-slate-400">{day.dayNumber}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Chart Legend */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 text-[11px] text-slate-500">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-emerald-500"></span> Completed</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-blue-500"></span> Confirmed</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-amber-400"></span> Pending</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-rose-400"></span> Cancelled</span>
                </div>
                <div className="text-slate-400 font-medium">
                  {reportData.totalAppointments} records plotted
                </div>
              </div>
            </div>
          </div>

          {/* If Monthly, show the 4-week summary breakdown cards */}
          {timeframeMode === 'monthly' && reportData.weeklyTrends && (
            <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {reportData.weeklyTrends.map(wk => (
                <div key={wk.weekNumber} className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 text-xs">
                  <div className="font-bold text-slate-800">{wk.weekLabel}</div>
                  <div className="text-indigo-600 font-extrabold text-sm mt-0.5">{wk.total} bookings</div>
                  <div className="text-[10px] text-slate-500 font-medium">₱{wk.revenue.toLocaleString()}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Col: Optical Service Distribution & Peak Hours */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Service Distribution Breakdown */}
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-1 flex items-center justify-between">
              <span>Top Optical Services</span>
              <span className="text-xs font-semibold text-indigo-600">{reportData.serviceBreakdown.length} services</span>
            </h3>
            <p className="text-xs text-slate-500 mb-4">Service volume share in selected timeframe</p>

            <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
              {reportData.serviceBreakdown.length === 0 || reportData.totalAppointments === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  No service transactions in this timeframe.
                </div>
              ) : (
                reportData.serviceBreakdown.map(svc => (
                  <div key={svc.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 truncate max-w-[180px]" title={svc.name}>
                        {svc.name}
                      </span>
                      <div className="text-right">
                        <span className="font-extrabold text-slate-900">{svc.count}</span>
                        <span className="text-slate-400 text-[10px] ml-1">({svc.percentage}%)</span>
                        <span className="text-emerald-700 font-bold text-[11px] ml-2">₱{svc.revenue.toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-indigo-600 h-full rounded-full transition-all"
                        style={{ width: `${Math.min(svc.percentage, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Peak Appointment Time Slots */}
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-1.5">
              <Clock size={16} className="text-indigo-600" />
              <span>Time Slot Demand</span>
            </h3>
            <p className="text-xs text-slate-500 mb-3">Popular scheduled hours in this period</p>

            <div className="flex flex-wrap gap-2">
              {reportData.timeSlotBreakdown.length === 0 ? (
                <span className="text-xs text-slate-400">No scheduled times recorded.</span>
              ) : (
                reportData.timeSlotBreakdown.slice(0, 8).map(slot => (
                  <div 
                    key={slot.time}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                  >
                    <span className="font-mono text-indigo-700">{slot.time}</span>
                    <span className="bg-indigo-100 text-indigo-800 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                      {slot.count}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

      {/* 4. Filterable Transaction Ledger & Detailed History Table */}
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xs border border-slate-200 overflow-hidden">
        
        {/* Ledger Header & Search */}
        <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-slate-900">
                {timeframeMode === 'weekly' ? 'Weekly Transaction History' : 'Monthly Transaction History'}
              </h3>
              <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-bold">
                {displayedAppointments.length} item{displayedAppointments.length !== 1 ? 's' : ''}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Audited records spanning {reportData.range.label}
              {selectedDayFilter && <span className="font-semibold text-indigo-600"> (Filtered to {selectedDayFilter})</span>}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
            {/* Search within period */}
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search patient, ID, service..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-base sm:text-sm bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all sm:w-64"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="min-h-[40px] px-3 py-2 border border-slate-200 rounded-xl text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold text-slate-700 cursor-pointer"
            >
              <option value="All">All Statuses ({reportData.totalAppointments})</option>
              <option value="Completed">Completed ({reportData.completedCount})</option>
              <option value="Confirmed">Confirmed ({reportData.confirmedCount})</option>
              <option value="Pending">Pending ({reportData.pendingCount})</option>
              <option value="Cancelled">Cancelled ({reportData.cancelledCount})</option>
            </select>
          </div>
        </div>

        {/* Mobile Ledger Card View */}
        <div className="block lg:hidden divide-y divide-slate-100">
          {displayedAppointments.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">
              No transaction records found for the selected criteria in {reportData.range.label}.
            </div>
          ) : (
            displayedAppointments.map(apt => {
              const patient = getPatient(apt.patientId);
              const serviceName = getServiceName(apt.serviceId);
              const fee = getServicePrice(apt.serviceId);

              return (
                <div key={apt.id} className="p-4 space-y-2.5 bg-white hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                      {apt.id}
                    </span>
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      apt.status === 'Completed' ? 'bg-blue-100 text-blue-800' :
                      apt.status === 'Confirmed' ? 'bg-emerald-100 text-emerald-800' :
                      apt.status === 'Pending' ? 'bg-amber-100 text-amber-800' :
                      'bg-rose-100 text-rose-800'
                    }`}>
                      {apt.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Patient</div>
                      <div className="font-bold text-slate-900 text-sm">
                        {patient ? `${patient.firstName} ${patient.lastName}` : 'Guest / Patient'}
                      </div>
                      <div className="text-slate-500 text-[11px] truncate">{patient?.phone || patient?.email}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Service & Fee</div>
                      <div className="font-semibold text-slate-800">{serviceName}</div>
                      <div className="text-emerald-700 font-bold">₱ {fee.toFixed(2)}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 p-2 rounded-xl">
                    <span className="font-semibold">{apt.date}</span>
                    <span className="font-medium text-slate-500 flex items-center gap-1"><Clock size={12} /> {apt.time}</span>
                  </div>

                  {onSelectAppointment && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => onSelectAppointment(apt)}
                        className="text-xs font-semibold px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 flex items-center gap-1 cursor-pointer"
                      >
                        <Eye size={13} /> View Slip / Action
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Ledger Table */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider">
                <th className="p-4 whitespace-nowrap">Transaction ID</th>
                <th className="p-4 whitespace-nowrap">Date & Time</th>
                <th className="p-4 whitespace-nowrap">Patient Name</th>
                <th className="p-4 whitespace-nowrap">Service</th>
                <th className="p-4 whitespace-nowrap">Fee (PHP)</th>
                <th className="p-4 whitespace-nowrap">Status</th>
                <th className="p-4 whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-slate-100">
              {displayedAppointments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-500">
                    No transactions found for the timeframe {reportData.range.label}.
                  </td>
                </tr>
              ) : (
                displayedAppointments.map(apt => {
                  const patient = getPatient(apt.patientId);
                  const serviceName = getServiceName(apt.serviceId);
                  const fee = getServicePrice(apt.serviceId);

                  return (
                    <tr key={apt.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4 font-mono font-bold text-xs text-indigo-600">
                        {apt.id}
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-slate-900">{apt.date}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Clock size={12} /> {apt.time}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-slate-900">
                          {patient ? `${patient.firstName} ${patient.lastName}` : 'Guest / Patient'}
                        </div>
                        <div className="text-xs text-slate-500">{patient?.phone || patient?.email}</div>
                      </td>
                      <td className="p-4 text-xs font-medium text-slate-800">
                        {serviceName}
                      </td>
                      <td className="p-4 font-bold text-slate-900">
                        ₱ {fee.toFixed(2)}
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex text-xs font-semibold px-2.5 py-1 rounded-md ${
                          apt.status === 'Completed' ? 'bg-blue-100 text-blue-800' :
                          apt.status === 'Confirmed' ? 'bg-emerald-100 text-emerald-800' :
                          apt.status === 'Pending' ? 'bg-amber-100 text-amber-800' :
                          'bg-rose-100 text-rose-800'
                        }`}>
                          {apt.status}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {onSelectAppointment && (
                            <button
                              type="button"
                              onClick={() => onSelectAppointment(apt)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer text-xs font-semibold flex items-center gap-1"
                              title="View Details / Print Slip"
                            >
                              <Eye size={14} />
                              <span>View Slip</span>
                            </button>
                          )}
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

      {/* 5. Formal Printable Report Statement Modal */}
      {showPrintModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 relative my-auto border border-slate-200 max-h-[90vh] overflow-y-auto">
            
            <button
              type="button"
              onClick={() => setShowPrintModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>

            {/* Official Clinic Report Header */}
            <div className="text-center border-b border-slate-200 pb-5 mb-5">
              <div className="text-xs font-extrabold text-indigo-700 uppercase tracking-widest mb-1">
                Sarceno-Villareal Optical Clinic
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                Official Clinical & Financial Report
              </h2>
              <p className="text-xs text-slate-500">Poblacion, Tabuc, Mambusao, Capiz</p>
              
              <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-xs font-bold text-indigo-900">
                <span>Timeframe: {reportData.timeframeMode.toUpperCase()} ({reportData.range.label})</span>
              </div>
            </div>

            {/* Summary Statistics in Print Layout */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 mb-6 text-xs">
              <div>
                <span className="text-slate-500 block">Total Volume:</span>
                <span className="text-base font-extrabold text-slate-900">{reportData.totalAppointments} Bookings</span>
              </div>
              <div>
                <span className="text-slate-500 block">Total Revenue:</span>
                <span className="text-base font-extrabold text-emerald-700">₱{reportData.totalRevenue.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Completed:</span>
                <span className="text-base font-extrabold text-blue-700">{reportData.completedCount} ({reportData.completionRate}%)</span>
              </div>
              <div>
                <span className="text-slate-500 block">Unique Clients:</span>
                <span className="text-base font-extrabold text-slate-900">{reportData.uniquePatientsCount} Patients</span>
              </div>
            </div>

            {/* Services Summary Table */}
            <div className="mb-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Service Volume & Revenue Breakdown
              </h4>
              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-100 text-slate-600 font-bold">
                  <tr>
                    <th className="p-2.5">Optical Service</th>
                    <th className="p-2.5 text-center">Unit Price</th>
                    <th className="p-2.5 text-center">Booked</th>
                    <th className="p-2.5 text-right">Subtotal Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reportData.serviceBreakdown.map(svc => (
                    <tr key={svc.id}>
                      <td className="p-2.5 font-semibold text-slate-800">{svc.name}</td>
                      <td className="p-2.5 text-center text-slate-600">₱{svc.price.toFixed(2)}</td>
                      <td className="p-2.5 text-center font-bold text-slate-900">{svc.count}</td>
                      <td className="p-2.5 text-right font-bold text-emerald-700">₱{svc.revenue.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Itemized Transactions snippet */}
            <div className="mb-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Itemized Transaction Ledger ({displayedAppointments.length} records)
              </h4>
              <div className="max-h-[220px] overflow-y-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold sticky top-0">
                    <tr>
                      <th className="p-2">ID</th>
                      <th className="p-2">Date & Time</th>
                      <th className="p-2">Patient</th>
                      <th className="p-2">Service</th>
                      <th className="p-2">Status</th>
                      <th className="p-2 text-right">Fee</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayedAppointments.map(a => {
                      const p = getPatient(a.patientId);
                      return (
                        <tr key={a.id}>
                          <td className="p-2 font-mono font-bold text-indigo-600">{a.id}</td>
                          <td className="p-2">{a.date} {a.time}</td>
                          <td className="p-2 font-semibold">{p ? `${p.firstName} ${p.lastName}` : 'Guest'}</td>
                          <td className="p-2">{getServiceName(a.serviceId)}</td>
                          <td className="p-2 font-semibold">{a.status}</td>
                          <td className="p-2 text-right font-bold">₱{getServicePrice(a.serviceId).toFixed(2)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Signatory certification section */}
            <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-8 text-center text-xs text-slate-600 mb-6">
              <div>
                <div className="border-b border-slate-400 pb-6 mb-1"></div>
                <span className="font-bold block text-slate-800">Authorized Clinic Administrator</span>
                <span className="text-[10px] text-slate-400">Records Audit & Verification</span>
              </div>
              <div>
                <div className="border-b border-slate-400 pb-6 mb-1"></div>
                <span className="font-bold block text-slate-800">Licensed Optometrist / Director</span>
                <span className="text-[10px] text-slate-400">Sarceno-Villareal Optical Clinic</span>
              </div>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] py-2.5 bg-indigo-600 text-white rounded-xl text-xs sm:text-sm font-bold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <Printer size={16} />
                <span>Print Document</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                className="min-h-[44px] py-2.5 border border-slate-200 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
