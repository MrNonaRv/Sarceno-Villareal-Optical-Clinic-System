import { 
  startOfWeek, 
  endOfWeek, 
  startOfMonth, 
  endOfMonth, 
  format, 
  addWeeks, 
  subWeeks, 
  addMonths, 
  subMonths, 
  eachDayOfInterval,
  parseISO,
  isWithinInterval,
  getWeek,
  getYear,
  startOfDay,
  endOfDay
} from 'date-fns';
import { Appointment, Service, User } from '../types';

export type TimeframeMode = 'weekly' | 'monthly';

export interface TimeframeRange {
  start: Date;
  end: Date;
  startStr: string; // YYYY-MM-DD
  endStr: string;   // YYYY-MM-DD
  label: string;
  subLabel: string;
}

export interface ServiceReportItem {
  id: string;
  name: string;
  price: number;
  count: number;
  completedCount: number;
  revenue: number;
  percentage: number;
}

export interface DayTrendItem {
  dateStr: string; // YYYY-MM-DD
  dayLabel: string; // e.g. Mon, Aug 24
  shortDay: string; // Mon
  dayNumber: string; // 24
  total: number;
  completed: number;
  confirmed: number;
  pending: number;
  cancelled: number;
  revenue: number;
}

export interface WeekTrendItem {
  weekLabel: string; // e.g. Week 1 (Aug 1 - Aug 7)
  weekNumber: number;
  total: number;
  completed: number;
  confirmed: number;
  pending: number;
  cancelled: number;
  revenue: number;
}

export interface TimeSlotReportItem {
  time: string;
  count: number;
  percentage: number;
}

export interface AggregatedReportData {
  timeframeMode: TimeframeMode;
  range: TimeframeRange;
  totalAppointments: number;
  pendingCount: number;
  confirmedCount: number;
  completedCount: number;
  cancelledCount: number;
  completionRate: number; // percentage 0-100
  cancellationRate: number; // percentage 0-100
  totalRevenue: number; // Confirmed + Completed
  realizedRevenue: number; // Completed only
  projectedPendingRevenue: number; // Pending only
  lostRevenue: number; // Cancelled
  averageRevenuePerBooking: number;
  uniquePatientsCount: number;
  serviceBreakdown: ServiceReportItem[];
  dailyTrends: DayTrendItem[];
  weeklyTrends?: WeekTrendItem[];
  timeSlotBreakdown: TimeSlotReportItem[];
  filteredAppointments: Appointment[];
}

/**
 * Get date range for Weekly view based on an anchor date
 */
export function getWeeklyRange(anchorDate: Date = new Date()): TimeframeRange {
  const start = startOfWeek(anchorDate, { weekStartsOn: 1 }); // Monday
  const end = endOfWeek(anchorDate, { weekStartsOn: 1 }); // Sunday
  const startStr = format(start, 'yyyy-MM-dd');
  const endStr = format(end, 'yyyy-MM-dd');
  const weekNum = getWeek(anchorDate, { weekStartsOn: 1 });
  const year = getYear(anchorDate);

  return {
    start,
    end,
    startStr,
    endStr,
    label: `${format(start, 'MMM d')} - ${format(end, 'MMM d, yyyy')}`,
    subLabel: `Week ${weekNum}, ${year}`
  };
}

/**
 * Get date range for Monthly view based on an anchor date
 */
export function getMonthlyRange(anchorDate: Date = new Date()): TimeframeRange {
  const start = startOfMonth(anchorDate);
  const end = endOfMonth(anchorDate);
  const startStr = format(start, 'yyyy-MM-dd');
  const endStr = format(end, 'yyyy-MM-dd');

  return {
    start,
    end,
    startStr,
    endStr,
    label: format(anchorDate, 'MMMM yyyy'),
    subLabel: `${format(start, 'MMM d')} - ${format(end, 'MMM d, yyyy')}`
  };
}

/**
 * Check if a date string YYYY-MM-DD falls within a given start and end Date
 */
export function isDateInRange(dateStr: string, start: Date, end: Date): boolean {
  if (!dateStr) return false;
  try {
    const startStr = format(start, 'yyyy-MM-dd');
    const endStr = format(end, 'yyyy-MM-dd');
    return dateStr >= startStr && dateStr <= endStr;
  } catch {
    return false;
  }
}

/**
 * Step backward or forward in time
 */
export function shiftTimeframe(anchorDate: Date, mode: TimeframeMode, direction: 'prev' | 'next'): Date {
  if (mode === 'weekly') {
    return direction === 'next' ? addWeeks(anchorDate, 1) : subWeeks(anchorDate, 1);
  } else {
    return direction === 'next' ? addMonths(anchorDate, 1) : subMonths(anchorDate, 1);
  }
}

/**
 * Aggregate and compute full analytics for a given timeframe
 */
export function aggregateReportData(
  appointments: Appointment[],
  services: Service[],
  users: User[],
  mode: TimeframeMode,
  anchorDate: Date
): AggregatedReportData {
  const range = mode === 'weekly' ? getWeeklyRange(anchorDate) : getMonthlyRange(anchorDate);

  // Filter appointments falling strictly in [range.startStr, range.endStr]
  const filtered = appointments.filter(apt => {
    return apt.date >= range.startStr && apt.date <= range.endStr;
  });

  const getServicePrice = (serviceId: string) => {
    return services.find(s => s.id === serviceId)?.price || 500;
  };

  const getServiceName = (serviceId: string) => {
    return services.find(s => s.id === serviceId)?.name || 'General Optical Care';
  };

  const totalAppointments = filtered.length;
  const pendingCount = filtered.filter(a => a.status === 'Pending').length;
  const confirmedCount = filtered.filter(a => a.status === 'Confirmed').length;
  const completedCount = filtered.filter(a => a.status === 'Completed').length;
  const cancelledCount = filtered.filter(a => a.status === 'Cancelled').length;

  const validAppointments = filtered.filter(a => a.status !== 'Cancelled');
  const completionRate = validAppointments.length > 0 
    ? Math.round((completedCount / validAppointments.length) * 100) 
    : 0;
  const cancellationRate = totalAppointments > 0 
    ? Math.round((cancelledCount / totalAppointments) * 100) 
    : 0;

  const totalRevenue = filtered
    .filter(a => a.status === 'Confirmed' || a.status === 'Completed')
    .reduce((sum, a) => sum + getServicePrice(a.serviceId), 0);

  const realizedRevenue = filtered
    .filter(a => a.status === 'Completed')
    .reduce((sum, a) => sum + getServicePrice(a.serviceId), 0);

  const projectedPendingRevenue = filtered
    .filter(a => a.status === 'Pending')
    .reduce((sum, a) => sum + getServicePrice(a.serviceId), 0);

  const lostRevenue = filtered
    .filter(a => a.status === 'Cancelled')
    .reduce((sum, a) => sum + getServicePrice(a.serviceId), 0);

  const activeRevenueBookings = confirmedCount + completedCount;
  const averageRevenuePerBooking = activeRevenueBookings > 0 
    ? Math.round(totalRevenue / activeRevenueBookings) 
    : 0;

  // Unique patient calculation
  const uniquePatientIds = new Set(filtered.map(a => a.patientId));
  const uniquePatientsCount = uniquePatientIds.size;

  // Service breakdown
  const serviceMap = new Map<string, { count: number; completedCount: number; revenue: number }>();
  
  services.forEach(svc => {
    serviceMap.set(svc.id, { count: 0, completedCount: 0, revenue: 0 });
  });

  filtered.forEach(apt => {
    const existing = serviceMap.get(apt.serviceId) || { count: 0, completedCount: 0, revenue: 0 };
    existing.count += 1;
    if (apt.status === 'Completed') {
      existing.completedCount += 1;
    }
    if (apt.status === 'Confirmed' || apt.status === 'Completed') {
      existing.revenue += getServicePrice(apt.serviceId);
    }
    serviceMap.set(apt.serviceId, existing);
  });

  const serviceBreakdown: ServiceReportItem[] = services.map(svc => {
    const stats = serviceMap.get(svc.id) || { count: 0, completedCount: 0, revenue: 0 };
    return {
      id: svc.id,
      name: svc.name,
      price: svc.price,
      count: stats.count,
      completedCount: stats.completedCount,
      revenue: stats.revenue,
      percentage: totalAppointments > 0 ? Math.round((stats.count / totalAppointments) * 100) : 0
    };
  }).sort((a, b) => b.count - a.count);

  // Daily Trend generation
  const daysInInterval = eachDayOfInterval({ start: range.start, end: range.end });
  const dailyTrends: DayTrendItem[] = daysInInterval.map(day => {
    const dateStr = format(day, 'yyyy-MM-dd');
    const dayAppointments = filtered.filter(a => a.date === dateStr);
    
    const dayCompleted = dayAppointments.filter(a => a.status === 'Completed').length;
    const dayConfirmed = dayAppointments.filter(a => a.status === 'Confirmed').length;
    const dayPending = dayAppointments.filter(a => a.status === 'Pending').length;
    const dayCancelled = dayAppointments.filter(a => a.status === 'Cancelled').length;
    
    const dayRevenue = dayAppointments
      .filter(a => a.status === 'Confirmed' || a.status === 'Completed')
      .reduce((sum, a) => sum + getServicePrice(a.serviceId), 0);

    return {
      dateStr,
      dayLabel: format(day, 'EEE, MMM d'),
      shortDay: format(day, 'EEE'),
      dayNumber: format(day, 'd'),
      total: dayAppointments.length,
      completed: dayCompleted,
      confirmed: dayConfirmed,
      pending: dayPending,
      cancelled: dayCancelled,
      revenue: dayRevenue
    };
  });

  // For monthly view, also produce weekly aggregates (Week 1, Week 2, Week 3, Week 4, etc.)
  let weeklyTrends: WeekTrendItem[] | undefined = undefined;
  if (mode === 'monthly') {
    const weeks: WeekTrendItem[] = [];
    const chunks = 4; // Or partition by calendar weeks
    const days = dailyTrends;
    const chunkSize = Math.ceil(days.length / 4);

    for (let i = 0; i < 4; i++) {
      const slice = days.slice(i * chunkSize, (i + 1) * chunkSize);
      if (slice.length === 0) continue;
      const startDay = slice[0];
      const endDay = slice[slice.length - 1];
      const total = slice.reduce((acc, d) => acc + d.total, 0);
      const completed = slice.reduce((acc, d) => acc + d.completed, 0);
      const confirmed = slice.reduce((acc, d) => acc + d.confirmed, 0);
      const pending = slice.reduce((acc, d) => acc + d.pending, 0);
      const cancelled = slice.reduce((acc, d) => acc + d.cancelled, 0);
      const revenue = slice.reduce((acc, d) => acc + d.revenue, 0);

      weeks.push({
        weekLabel: `Wk ${i + 1} (${startDay.dayNumber}-${endDay.dayNumber} ${format(range.start, 'MMM')})`,
        weekNumber: i + 1,
        total,
        completed,
        confirmed,
        pending,
        cancelled,
        revenue
      });
    }
    weeklyTrends = weeks;
  }

  // Time slot distribution breakdown
  const timeSlotMap = new Map<string, number>();
  filtered.forEach(apt => {
    const t = apt.time || 'Unspecified';
    timeSlotMap.set(t, (timeSlotMap.get(t) || 0) + 1);
  });

  const timeSlotBreakdown: TimeSlotReportItem[] = Array.from(timeSlotMap.entries())
    .map(([time, count]) => ({
      time,
      count,
      percentage: totalAppointments > 0 ? Math.round((count / totalAppointments) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count);

  return {
    timeframeMode: mode,
    range,
    totalAppointments,
    pendingCount,
    confirmedCount,
    completedCount,
    cancelledCount,
    completionRate,
    cancellationRate,
    totalRevenue,
    realizedRevenue,
    projectedPendingRevenue,
    lostRevenue,
    averageRevenuePerBooking,
    uniquePatientsCount,
    serviceBreakdown,
    dailyTrends,
    weeklyTrends,
    timeSlotBreakdown,
    filteredAppointments: filtered.sort((a, b) => {
      // Sort by date desc, then time
      return b.date.localeCompare(a.date) || a.time.localeCompare(b.time);
    })
  };
}

/**
 * Export report transactions to CSV string
 */
export function exportReportToCSV(
  reportData: AggregatedReportData,
  services: Service[],
  users: User[]
): string {
  const getPatient = (id: string) => users.find(u => u.id === id);
  const getService = (id: string) => services.find(s => s.id === id);

  const headers = [
    'Reference ID',
    'Appointment Date',
    'Appointment Time',
    'Patient Name',
    'Patient Email',
    'Patient Phone',
    'Service Name',
    'Estimated Fee (PHP)',
    'Status',
    'Notes'
  ];

  const rows = reportData.filteredAppointments.map(apt => {
    const p = getPatient(apt.patientId);
    const s = getService(apt.serviceId);
    const patientName = p ? `${p.firstName} ${p.lastName}` : 'Guest / Patient';
    const email = p?.email || 'N/A';
    const phone = p?.phone || 'N/A';
    const serviceName = s?.name || 'Optical Care';
    const fee = s?.price || 500;
    const notes = (apt.additionalNotes || '').replace(/"/g, '""');

    return [
      `"${apt.id}"`,
      `"${apt.date}"`,
      `"${apt.time}"`,
      `"${patientName}"`,
      `"${email}"`,
      `"${phone}"`,
      `"${serviceName}"`,
      fee.toFixed(2),
      `"${apt.status}"`,
      `"${notes}"`
    ].join(',');
  });

  const metadataRows = [
    `"Sarceno-Villareal Optical Clinic - Transaction & Operational Report"`,
    `"Report Timeframe:","${reportData.timeframeMode.toUpperCase()} (${reportData.range.label})"`,
    `"Date Range:","${reportData.range.startStr} to ${reportData.range.endStr}"`,
    `"Generated At:","${new Date().toLocaleString()}"`,
    `"Total Bookings:","${reportData.totalAppointments}"`,
    `"Completed:","${reportData.completedCount}"`,
    `"Confirmed:","${reportData.confirmedCount}"`,
    `"Pending:","${reportData.pendingCount}"`,
    `"Cancelled:","${reportData.cancelledCount}"`,
    `"Total Revenue (PHP):","${reportData.totalRevenue.toFixed(2)}"`,
    `"Realized Revenue (PHP):","${reportData.realizedRevenue.toFixed(2)}"`,
    ``
  ];

  return [...metadataRows, headers.join(','), ...rows].join('\n');
}

/**
 * Trigger CSV download in browser
 */
export function downloadCSV(csvContent: string, filename: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
