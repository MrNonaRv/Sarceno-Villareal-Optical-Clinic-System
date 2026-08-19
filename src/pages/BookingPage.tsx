import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar, User, Mail, Clock, CheckCircle2, Copy, Check, Printer, PlusCircle } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { getServices, addAppointment } from '../lib/db';
import { Appointment, Service } from '../types';

export function BookingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    serviceId: '',
    date: '',
    time: '',
    notes: ''
  });

  const [isSuccess, setIsSuccess] = useState(false);
  const [createdAppointment, setCreatedAppointment] = useState<Appointment | null>(null);

  useEffect(() => {
    async function load() {
      const s = await getServices();
      setServices(s);
      
      const paramServiceId = searchParams.get('serviceId');
      if (paramServiceId && s.some(svc => svc.id === paramServiceId)) {
        setFormData(prev => ({ ...prev, serviceId: paramServiceId }));
      }
    }
    load();
    
    if (user) {
      setFormData(prev => ({
        ...prev,
        fullName: `${user.firstName} ${user.lastName}`,
        email: user.email
      }));
    } else {
      // For a real app, require login. Let's redirect to login if not logged in.
      navigate('/login');
    }
  }, [user, navigate, searchParams]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSelectTime = (t: string) => {
    setFormData(prev => ({ ...prev, time: t }));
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
      date: '',
      time: '',
      notes: ''
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError("You must be logged in to book an appointment.");
      return;
    }
    if (!formData.time) {
      setError("Please select a preferred appointment time slot.");
      return;
    }
    
    setIsLoading(true);
    setError('');

    try {
      const newApt = await addAppointment({
        patientId: user.id,
        serviceId: formData.serviceId,
        date: formData.date,
        time: formData.time,
        additionalNotes: formData.notes
      });

      setCreatedAppointment(newApt);
      setIsSuccess(true);
    } catch (err: any) {
      setError(err.message || "Failed to book appointment.");
    } finally {
      setIsLoading(false);
    }
  };

  const selectedService = services.find(s => s.id === formData.serviceId);

  // Generate available time slots
  const timeSlots = [
    "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", 
    "11:00 AM", "11:30 AM", "01:00 PM", "01:30 PM", 
    "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM"
  ];

  const todayStr = new Date().toISOString().split('T')[0];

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
                      {s.name} - ₱{s.price.toFixed(2)} ({s.durationMinutes} mins)
                    </option>
                  ))}
                </select>
                {selectedService && (
                  <p className="mt-2 text-xs text-slate-600 bg-indigo-50/70 p-3 rounded-xl border border-indigo-100">
                    {selectedService.description}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Preferred Date *</label>
                <input 
                  type="date" 
                  name="date"
                  min={todayStr}
                  required
                  value={formData.date}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-base sm:text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">Preferred Time Slot *</label>
                  {formData.time && (
                    <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                      Selected: {formData.time}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-2.5">
                  {timeSlots.map(t => {
                    const isSelected = formData.time === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleSelectTime(t)}
                        className={`min-h-[44px] py-2 px-2.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer text-center flex items-center justify-center active:scale-95 ${
                          isSelected
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs ring-2 ring-indigo-200 font-bold'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50'
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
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
                  <span>Confirm Appointment</span>
                )}
              </button>
          </div>
        </form>
      </div>
    </div>
  );
}
