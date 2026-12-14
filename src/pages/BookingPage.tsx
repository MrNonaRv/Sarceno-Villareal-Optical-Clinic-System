import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar, User, Mail, Clock, CheckCircle2, Copy, Check, Printer, PlusCircle, AlertCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { getServices, addAppointment, getAppointments, subscribeToAppointments, getDateAvailability } from '../lib/db';
import { notifyPatient } from '../lib/sms';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Appointment, Service } from '../types';
import { CalendarPicker } from '../components/CalendarPicker';

export function BookingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [services, setServices] = useState<Service[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    serviceId: '',
    date: todayStr,
    time: '',
    notes: ''
  });

  const [isSuccess, setIsSuccess] = useState(false);
  const [createdAppointment, setCreatedAppointment] = useState<Appointment | null>(null);

  useEffect(() => {
    async function load() {
      const [s, apts] = await Promise.all([
        getServices(),
        getAppointments()
      ]);
      setServices(s);
      setAppointments(apts);
      
      const paramServiceId = searchParams.get('serviceId');
      if (paramServiceId && s.some(svc => svc.id === paramServiceId)) {
        setFormData(prev => ({ ...prev, serviceId: paramServiceId }));
      } else if (s.length > 0) {
        setFormData(prev => ({ ...prev, serviceId: s[0].id }));
      }
    }
    load();

    const unsubscribe = subscribeToAppointments((liveApts) => {
      setAppointments(liveApts);
    });

    if (user) {
      setFormData(prev => ({
        ...prev,
        fullName: `${user.firstName} ${user.lastName}`,
        email: user.email,
        phone: user.phone || ''
      }));
    } else {
      navigate('/login');
    }

    return () => unsubscribe();
  }, [user, navigate, searchParams]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSelectDate = (d: string) => {
    setFormData(prev => ({ ...prev, date: d }));
    setError('');
  };

  const handleSelectTime = (t: string) => {
    setFormData(prev => ({ ...prev, time: t }));
    setError('');
  };

  const handleCopyReference = () => {
    if (createdAppointment) {
      navigator.clipboard.writeText(createdAppointment.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleBookAnother = () => {
    setIsSuccess(false);
    setCreatedAppointment(null);
    setFormData(prev => ({
      ...prev,
      serviceId: services[0]?.id || '',
      date: todayStr,
      time: '',
      notes: ''
    }));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError("You must be logged in to book an appointment.");
      return;
    }
    if (!formData.serviceId) {
      setError("Please select an optical service.");
      return;
    }
    if (!formData.date) {
      setError("Please choose a date on the calendar.");
      return;
    }

    // Client-side instant capacity verification
    const availability = getDateAvailability(appointments, formData.date);
    if (availability.isFullyBooked) {
      setError(`Date ${formData.date} has already reached the maximum capacity of 6 clients. Please select another date.`);
      return;
    }

    if (!formData.time) {
      setError("Please select an available time slot for your chosen date.");
      return;
    }

    // Client-side instant slot conflict verification
    if (availability.bookedSlots.includes(formData.time)) {
      setError(`The ${formData.time} time slot on ${formData.date} has already been taken. Please choose another time slot.`);
      return;
    }
    
    // Mobile number is required so we can send SMS updates (PH format)
    let phoneDigits = formData.phone.replace(/[^\d]/g, '');
    if (phoneDigits.startsWith('63')) phoneDigits = '0' + phoneDigits.slice(2);
    if (!/^09\d{9}$/.test(phoneDigits)) {
      setError('Please enter a valid mobile number (e.g. 09171234567) so we can text you about your appointment.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      if (phoneDigits !== (user.phone || '')) {
        try { await updateDoc(doc(db, 'users', user.id), { phone: phoneDigits }); } catch (e) { console.warn('Could not save phone', e); }
      }
      const newApt = await addAppointment({
        patientId: user.id,
        serviceId: formData.serviceId,
        date: formData.date,
        time: formData.time,
        additionalNotes: formData.notes
      });

      setCreatedAppointment(newApt);
      setIsSuccess(true);
      
      // Immediate confirmation SMS
      notifyPatient(
        user.id, 
        `Sarceno-Villareal Optical Clinic: Your appointment request for ${formData.date} at ${formData.time} was received. We will confirm shortly.`,
        undefined,
        phoneDigits
      );

      // Same-Day Appointment Reminder SMS (scheduled for 08:00 AM on the appointment date)
      const reminderScheduledStr = `${formData.date} 08:00AM`;
      const patientFirstName = user.firstName || 'Client';
      const serviceObj = services.find(s => s.id === formData.serviceId);
      const serviceName = serviceObj ? serviceObj.name : 'Eye Care Service';

      const reminderMsg = 
        `REMINDER: You have a booking with Sarceno-Villareal Optical Clinic Inc.\n\n` +
        `Hello ${patientFirstName},\n` +
        `This is just to remind you of your booking for ${serviceName} with Sarceno-Villareal Optical Clinic Inc.\n\n` +
        `Booking Details:\n` +
        `Date: ${formData.date}\n` +
        `Time: ${formData.time}\n` +
        `Service: ${serviceName}\n` +
        `Staff: Dr. Sarceno / Villareal\n\n` +
        `Service Location:\nPoblacion, Tabuc, Mambusao, Capiz Philippines\n\n` +
        `If you need further assistance with your booking, please contact us on 09171234567 or email us at support@sarcenovillarealoptical.com.\n\n` +
        `We are looking forward to meeting you.\n` +
        `Sarceno-Villareal Optical Clinic Inc`;

      notifyPatient(user.id, reminderMsg, reminderScheduledStr, phoneDigits);

    } catch (err: any) {
      setError(err.message || "Failed to book appointment.");
    } finally {
      setIsLoading(false);
    }
  };

  const selectedService = services.find(s => s.id === formData.serviceId);

  if (isSuccess && createdAppointment) {
    return (
      <div className="min-h-[calc(100vh-64px)] bg-slate-50 flex items-center justify-center p-3 sm:p-6 py-8 sm:py-12">
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-lg border border-slate-200 p-5 sm:p-8 w-full max-w-lg text-center">
          <div className="mx-auto w-14 h-14 sm:w-16 sm:h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mb-4 sm:mb-6 shadow-xs">
            <CheckCircle2 size={32} className="text-emerald-600 sm:w-9 sm:h-9" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-1 sm:mb-2">Appointment Confirmed!</h2>
          <p className="text-slate-500 text-xs sm:text-sm mb-6 sm:mb-8">Your eye care consultation has been scheduled.</p>
          
          <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-6 text-left space-y-3 sm:space-y-4 mb-6 sm:mb-8 border border-slate-200/80 text-sm">
            <div className="flex gap-3">
              <User size={18} className="text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Patient Name</div>
                <div className="font-semibold text-slate-900">{formData.fullName}</div>
              </div>
            </div>
            <div className="flex gap-3">
              <Calendar size={18} className="text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Date & Time</div>
                <div className="font-semibold text-slate-900">{formData.date} at {formData.time}</div>
              </div>
            </div>
            <div className="flex gap-3">
              <Clock size={18} className="text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Selected Service</div>
                <div className="font-semibold text-slate-900">
                  {selectedService ? selectedService.name : 'Eye Care Service'} 
                  {selectedService && ` (₱${selectedService.price.toFixed(2)})`}
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <Mail size={18} className="text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Contact Email</div>
                <div className="font-medium text-slate-900 truncate">{formData.email}</div>
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <div>
                <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">Reference ID</div>
                <div className="font-mono font-bold text-xs sm:text-sm text-indigo-600">{createdAppointment.id}</div>
              </div>
              <button 
                onClick={handleCopyReference}
                className="min-h-[38px] px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                title="Copy reference"
              >
                {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4">
            <button 
              onClick={handlePrint} 
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 cursor-pointer text-sm"
            >
              <Printer size={16} />
              <span>Print Slip</span>
            </button>
            <button 
              onClick={handleBookAnother} 
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-indigo-200 text-indigo-700 font-medium hover:bg-indigo-50 transition-colors flex items-center justify-center gap-2 cursor-pointer text-sm"
            >
              <PlusCircle size={16} />
              <span>Book Another</span>
            </button>
            <button 
              onClick={() => navigate('/patient-dashboard')} 
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition-colors shadow-xs cursor-pointer text-sm flex items-center justify-center"
            >
              My Appointments
            </button>
          </div>

          <div>
            <button 
              onClick={() => navigate('/')} 
              className="text-xs sm:text-sm text-slate-500 hover:text-slate-700 transition-colors cursor-pointer py-2"
            >
              ← Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 sm:py-12 px-3 sm:px-6 lg:px-8 flex justify-center">
      <div className="max-w-2xl w-full">
        
        <div className="text-center mb-6 sm:mb-10">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 mb-2 tracking-tight">Book Your Appointment</h1>
          <p className="text-sm sm:text-base text-slate-600">Schedule your eye care consultation in a few simple steps</p>
        </div>

        {error && <div className="mb-6 p-4 bg-rose-50 text-rose-700 rounded-xl border border-rose-100 text-sm font-medium">{error}</div>}

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl sm:rounded-3xl shadow-xs border border-slate-200 overflow-hidden">
          {/* Patient Info Section */}
          <div className="p-5 sm:p-8 border-b border-slate-100">
            <div className="flex items-center gap-2 mb-4 sm:mb-6">
              <User size={18} className="text-indigo-600" />
              <h3 className="text-base sm:text-lg font-bold text-slate-800">Patient Information</h3>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Full Name *</label>
                <input 
                  type="text" 
                  name="fullName"
                  required
                  value={formData.fullName}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all text-base sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Email Address *</label>
                <input 
                  type="email" 
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all text-base sm:text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Mobile Number * <span className="normal-case font-normal text-slate-400">(for SMS appointment updates)</span></label>
                <input
                  type="tel"
                  name="phone"
                  required
                  placeholder="09171234567"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all text-base sm:text-sm"
                />
              </div>
            </div>
          </div>

          {/* Appointment Details Section */}
          <div className="p-5 sm:p-8 bg-slate-50/40">
            <div className="flex items-center gap-2 mb-4 sm:mb-6">
              <Clock size={18} className="text-indigo-600" />
              <h3 className="text-base sm:text-lg font-bold text-slate-800">Appointment Details</h3>
            </div>

            <div className="space-y-5 sm:space-y-6">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Service Type *</label>
                <select 
                  name="serviceId"
                  required
                  value={formData.serviceId}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-base sm:text-sm"
                >
                  <option value="" disabled>Select an optical service</option>
                  {services.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} - ₱{s.price.toFixed(2)}
                    </option>
                  ))}
                </select>
                {selectedService && (
                  <p className="mt-2 text-xs text-slate-600 bg-indigo-50/70 p-3 rounded-xl border border-indigo-100">
                    {selectedService.description}
                  </p>
                )}
              </div>

              {/* Dynamic Interactive Color-Coded Calendar & Time Slot Selector */}
              <div>
                <CalendarPicker
                  selectedDate={formData.date}
                  selectedTime={formData.time}
                  onSelectDate={handleSelectDate}
                  onSelectTime={handleSelectTime}
                  appointments={appointments}
                />
              </div>
              
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Additional Notes (Optional)</label>
                <textarea 
                  name="notes"
                  rows={3}
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Any vision symptoms, previous prescriptions, or specific requests..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all resize-none text-base sm:text-sm"
                ></textarea>
              </div>
            </div>
          </div>
          
          <div className="p-4 sm:p-8 border-t border-slate-100 flex flex-col sm:flex-row justify-end gap-3 bg-white">
             <button 
                type="button"
                onClick={() => navigate('/')}
                className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 transition-colors cursor-pointer text-sm"
              >
                Cancel
              </button>
              <button 
                type="submit"
                disabled={isLoading}
                className="w-full sm:w-auto min-h-[46px] px-8 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition-colors shadow-xs disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer text-sm active:scale-98"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Booking...</span>
                  </>
                ) : (
                  <span>Book Appointment</span>
                )}
              </button>
          </div>
        </form>
      </div>
    </div>
  );
}
