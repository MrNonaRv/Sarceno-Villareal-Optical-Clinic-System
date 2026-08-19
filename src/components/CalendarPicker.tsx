import React, { useState, useMemo } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  Clock, 
  AlertCircle, 
  CheckCircle2, 
  Users,
  Info
} from 'lucide-react';
import { Appointment } from '../types';
import { 
  DAILY_CAPACITY_LIMIT, 
  STANDARD_TIME_SLOTS, 
  getActiveAppointmentsForDate, 
  getDateAvailability 
} from '../lib/db';

interface CalendarPickerProps {
  selectedDate: string; // YYYY-MM-DD
  selectedTime: string;
  onSelectDate: (date: string) => void;
  onSelectTime: (time: string) => void;
  appointments: Appointment[];
}

export function CalendarPicker({
  selectedDate,
  selectedTime,
  onSelectDate,
  onSelectTime,
  appointments
}: CalendarPickerProps) {
  // Current view month & year in calendar
  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => {
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [today]);

  const initialYear = selectedDate ? parseInt(selectedDate.split('-')[0], 10) : today.getFullYear();
  const initialMonth = selectedDate ? parseInt(selectedDate.split('-')[1], 10) - 1 : today.getMonth();

  const [viewYear, setViewYear] = useState(initialYear);
  const [viewMonth, setViewMonth] = useState(initialMonth);

  // Month navigation
  const prevMonth = () => {
    if (viewYear === today.getFullYear() && viewMonth <= today.getMonth()) {
      return; // Cannot go before current month
    }
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(prev => prev - 1);
    } else {
      setViewMonth(prev => prev - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(prev => prev + 1);
    } else {
      setViewMonth(prev => prev + 1);
    }
  };

  const jumpToToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    onSelectDate(todayStr);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Calculate calendar grid days
  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay();
    const totalDaysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const days = [];

    // Trailing days from previous month
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      days.push({
        dayNumber: prevMonthDays - i,
        isCurrentMonth: false,
        dateStr: ''
      });
    }

    // Days of current month
    for (let i = 1; i <= totalDaysInMonth; i++) {
      const mStr = String(viewMonth + 1).padStart(2, '0');
      const dStr = String(i).padStart(2, '0');
      const dateStr = `${viewYear}-${mStr}-${dStr}`;
      days.push({
        dayNumber: i,
        isCurrentMonth: true,
        dateStr
      });
    }

    // Leading days of next month to complete the 7-day grid rows
    const remainingDays = 42 - days.length; // 6 rows = 42 cells
    for (let i = 1; i <= remainingDays && days.length % 7 !== 0; i++) {
      days.push({
        dayNumber: i,
        isCurrentMonth: false,
        dateStr: ''
      });
    }

    return days;
  }, [viewYear, viewMonth]);

  // Selected date availability details
  const selectedDateAvailability = useMemo(() => {
    if (!selectedDate) return null;
    return getDateAvailability(appointments, selectedDate);
  }, [appointments, selectedDate]);

  // Check if prev button should be disabled
  const isPrevDisabled = viewYear === today.getFullYear() && viewMonth <= today.getMonth();

  return (
    <div className="space-y-6">
      {/* Dynamic Legend */}
      <div className="bg-slate-50/90 border border-slate-200/90 rounded-2xl p-3.5 sm:p-4">
        <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Info size={14} className="text-indigo-600" />
            Calendar Color Guide & Daily Capacity (Max 6 Clients/Day)
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="flex items-center gap-2 p-2 bg-white rounded-xl border border-emerald-200/80 shadow-2xs">
            <span className="w-3 h-3 rounded-full bg-emerald-500 shrink-0 ring-2 ring-emerald-100"></span>
            <span className="font-semibold text-emerald-900 truncate">Available (1-6 Open)</span>
          </div>
          <div className="flex items-center gap-2 p-2 bg-white rounded-xl border border-rose-200/80 shadow-2xs">
            <span className="w-3 h-3 rounded-full bg-rose-500 shrink-0 ring-2 ring-rose-100"></span>
            <span className="font-semibold text-rose-900 truncate">Fully Booked (6/6)</span>
          </div>
          <div className="flex items-center gap-2 p-2 bg-white rounded-xl border border-indigo-200/80 shadow-2xs">
            <span className="w-3 h-3 rounded-full bg-indigo-600 shrink-0 ring-2 ring-indigo-100"></span>
            <span className="font-semibold text-indigo-900 truncate">Selected Date</span>
          </div>
          <div className="flex items-center gap-2 p-2 bg-white rounded-xl border border-slate-200 shadow-2xs">
            <span className="w-3 h-3 rounded-full bg-slate-300 shrink-0"></span>
            <span className="font-medium text-slate-500 truncate">Past / Closed</span>
          </div>
        </div>
      </div>

      {/* Main Interactive Calendar Box */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Calendar Header: Month/Year navigation */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <CalendarIcon size={20} />
            </div>
            <div>
              <h4 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                {monthNames[viewMonth]} {viewYear}
              </h4>
              <p className="text-[11px] text-slate-500">Tap a date to view remaining slots</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={jumpToToday}
              className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={prevMonth}
              disabled={isPrevDisabled}
              className="min-h-[36px] w-9 h-9 flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              title="Previous Month"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={nextMonth}
              className="min-h-[36px] w-9 h-9 flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Next Month"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="p-3 sm:p-5">
          {/* Days of week header */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center">
            {daysOfWeek.map((day, idx) => (
              <div 
                key={day} 
                className={`text-xs font-bold py-1.5 ${
                  idx === 0 ? 'text-rose-500' : 'text-slate-500'
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Date cells grid */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {calendarDays.map((cell, index) => {
              if (!cell.isCurrentMonth || !cell.dateStr) {
                return (
                  <div
                    key={`empty-${index}`}
                    className="min-h-[58px] sm:min-h-[70px] p-1 rounded-xl bg-slate-50/40 text-slate-300 text-xs flex flex-col items-center justify-start opacity-30 select-none"
                  >
                    <span className="text-[11px] sm:text-xs mt-1">{cell.dayNumber}</span>
                  </div>
                );
              }

              const dateStr = cell.dateStr;
              const isPast = dateStr < todayStr;
              const isToday = dateStr === todayStr;
              const isSelected = selectedDate === dateStr;

              // Calculate active capacity
              const availability = getDateAvailability(appointments, dateStr);
              const { bookedCount, remainingSlots, isFullyBooked } = availability;

              // Dynamic color classification:
              // 1. Past: muted/greyed out
              // 2. Fully Booked (6/6): Distinct Rose/Red background & border
              // 3. Open (0 to 5 booked): Emerald / Green accent
              let cellClasses = "";
              let badge = null;

              if (isPast) {
                cellClasses = "bg-slate-50/80 border-slate-100 text-slate-400 cursor-not-allowed opacity-60";
              } else if (isFullyBooked) {
                // DISTINCT FULLY BOOKED COLOR
                cellClasses = isSelected
                  ? "bg-rose-100 border-rose-500 ring-2 ring-rose-400 text-rose-950 font-bold shadow-xs cursor-pointer"
                  : "bg-rose-50/90 border-rose-200 text-rose-800 hover:bg-rose-100 hover:border-rose-300 cursor-pointer";
                badge = (
                  <span className="mt-1 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold bg-rose-600 text-white rounded-md shadow-2xs whitespace-nowrap">
                    FULL ({bookedCount}/{DAILY_CAPACITY_LIMIT})
                  </span>
                );
              } else {
                // DISTINCT OPEN / AVAILABLE COLOR
                cellClasses = isSelected
                  ? "bg-indigo-50 border-indigo-600 ring-2 ring-indigo-500 text-indigo-950 font-bold shadow-xs cursor-pointer"
                  : "bg-white border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30 text-slate-800 cursor-pointer shadow-2xs";
                badge = (
                  <span className={`mt-1 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold rounded-md whitespace-nowrap ${
                    isSelected
                      ? 'bg-indigo-600 text-white'
                      : bookedCount > 0
                        ? 'bg-amber-100 text-amber-900 border border-amber-200'
                        : 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                  }`}>
                    {remainingSlots} open
                  </span>
                );
              }

              return (
                <button
                  key={dateStr}
                  type="button"
                  disabled={isPast}
                  onClick={() => {
                    if (!isPast) {
                      onSelectDate(dateStr);
                      // Clear selected time if the date is fully booked or if previous time is booked
                      if (isFullyBooked) {
                        onSelectTime('');
                      } else {
                        const activeSlots = availability.bookedSlots;
                        if (activeSlots.includes(selectedTime)) {
                          onSelectTime('');
                        }
                      }
                    }
                  }}
                  className={`min-h-[58px] sm:min-h-[70px] p-1.5 rounded-xl sm:rounded-2xl border transition-all flex flex-col items-center justify-between text-center relative ${cellClasses}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className={`text-xs sm:text-sm font-bold ${
                      isToday && !isSelected ? 'text-indigo-600 font-extrabold underline' : ''
                    }`}>
                      {cell.dayNumber}
                    </span>
                    {isToday && (
                      <span className="hidden sm:inline-block text-[8px] font-extrabold uppercase px-1 py-0.2 bg-indigo-100 text-indigo-700 rounded">
                        Today
                      </span>
                    )}
                  </div>

                  {/* Availability Badge */}
                  {!isPast && badge}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Summary Banner */}
        {selectedDate && selectedDateAvailability && (
          <div className={`p-4 sm:p-5 border-t border-slate-100 transition-colors ${
            selectedDateAvailability.isFullyBooked ? 'bg-rose-50/80' : 'bg-indigo-50/60'
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Selected Clinic Date
                </div>
                <div className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                  <span>{new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
                  {selectedDateAvailability.isFullyBooked ? (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-rose-600 text-white flex items-center gap-1 shadow-2xs">
                      <AlertCircle size={12} /> FULLY BOOKED
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-600 text-white flex items-center gap-1 shadow-2xs">
                      <CheckCircle2 size={12} /> {selectedDateAvailability.remainingSlots} Slots Open
                    </span>
                  )}
                </div>
              </div>

              {/* Capacity Progress Bar */}
              <div className="bg-white p-3 rounded-xl border border-slate-200 min-w-[200px] shadow-2xs">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
                  <span className="flex items-center gap-1">
                    <Users size={14} className="text-indigo-600" /> Daily Capacity:
                  </span>
                  <span className={selectedDateAvailability.isFullyBooked ? 'text-rose-600 font-bold' : 'text-slate-900 font-bold'}>
                    {selectedDateAvailability.bookedCount} / {DAILY_CAPACITY_LIMIT} Clients
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div 
                    className={`h-2.5 rounded-full transition-all ${
                      selectedDateAvailability.isFullyBooked 
                        ? 'bg-rose-500' 
                        : selectedDateAvailability.bookedCount > 3 
                          ? 'bg-amber-500' 
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${(selectedDateAvailability.bookedCount / DAILY_CAPACITY_LIMIT) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {selectedDateAvailability.isFullyBooked && (
              <div className="mt-3 p-3 bg-rose-100 border border-rose-200 rounded-xl text-xs font-semibold text-rose-800 flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-rose-600" />
                <span>
                  This date has reached the clinic's maximum daily limit of 6 clients. All time slots are locked. Please tap an open green date on the calendar above.
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Time Slot Picker for Selected Date */}
      {selectedDate && (
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Clock size={18} className="text-indigo-600" />
                Select Preferred Time Slot
              </h4>
              <p className="text-xs text-slate-500">
                Booked slots are disabled to prevent double bookings
              </p>
            </div>
            {selectedTime && (
              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-lg">
                Selected: {selectedTime}
              </span>
            )}
          </div>

          {selectedDateAvailability?.isFullyBooked ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300">
              <AlertCircle size={32} className="text-rose-500 mx-auto mb-2" />
              <div className="font-bold text-slate-800 text-sm">No Time Slots Available</div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                The 6 client daily limit has been reached for this date. Please select another date from the calendar to view available time slots.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {STANDARD_TIME_SLOTS.map((slot) => {
                const bookedSlots = selectedDateAvailability?.bookedSlots || [];
                const isBooked = bookedSlots.includes(slot);
                const isSelected = selectedTime === slot;

                if (isBooked) {
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={true}
                      className="min-h-[46px] py-2 px-3 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-100/90 text-slate-400 cursor-not-allowed flex items-center justify-between opacity-75 select-none"
                      title="This time slot is already booked"
                    >
                      <span className="line-through">{slot}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded">
                        Booked
                      </span>
                    </button>
                  );
                }

                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => onSelectTime(slot)}
                    className={`min-h-[46px] py-2 px-3 text-xs font-semibold rounded-xl border transition-all cursor-pointer flex items-center justify-between active:scale-95 shadow-2xs ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-600 ring-2 ring-indigo-200 font-bold shadow-xs'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40'
                    }`}
                  >
                    <span>{slot}</span>
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                      isSelected ? 'bg-indigo-700 text-white' : 'bg-emerald-50 text-emerald-700 font-bold'
                    }`}>
                      {isSelected ? '✓' : 'Open'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
