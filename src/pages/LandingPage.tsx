import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, ArrowRight, ShieldCheck, Clock, Users, Activity } from 'lucide-react';
import { getServices, seedServicesIfNeeded } from '../lib/db';
import { Service } from '../types';

export function LandingPage() {
  const navigate = useNavigate();
  const [services, setServices] = useState<Service[]>([]);

  useEffect(() => {
    async function load() {
      // First, try to seed services (admin only usually, but this is a helper to ensure they exist)
      // Note: In real life, seed script runs separately. Here we just fetch.
      const s = await getServices();
      setServices(s);
    }
    load();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-indigo-800 via-indigo-600 to-purple-700 overflow-hidden text-white">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&q=80&w=2000')] opacity-20 bg-cover bg-center mix-blend-overlay"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32 relative z-10 flex flex-col items-center text-center">
          <div className="bg-white/10 p-4 rounded-full backdrop-blur-sm mb-6 inline-block ring-1 ring-white/20">
            <Eye size={48} className="text-indigo-100" />
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 max-w-4xl">
            Sarceno-Villareal<br />Optical Clinic System
          </h1>
          <div className="flex items-center justify-center gap-2 mb-8 text-indigo-100 text-lg">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
            <span>Poblacion, Tabuc, Mambusao, Capiz</span>
          </div>
          <p className="text-lg md:text-xl text-indigo-50 mb-10 max-w-2xl font-light">
            Experience premium eye care with our team of dedicated optometrists. Book your appointment online and discover the clarity you deserve.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <button 
              onClick={() => navigate('/booking')}
              className="bg-white text-indigo-600 hover:bg-slate-50 px-8 py-3.5 rounded-lg font-semibold text-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
            >
              <CalendarIcon size={20} />
              Book Appointment
            </button>
            <a 
              href="#services"
              className="bg-indigo-700/50 hover:bg-indigo-700/70 backdrop-blur-sm border border-indigo-300/30 text-white px-8 py-3.5 rounded-lg font-medium text-lg transition-all flex items-center justify-center"
            >
              Learn More
            </a>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section id="about" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-4">Why Choose Us?</h2>
              <p className="text-slate-600 mb-10 text-lg">We combine expertise, compassion, and cutting-edge technology to deliver exceptional eye care.</p>
              
              <div className="space-y-8">
                <Feature icon={<ShieldCheck size={24} />} title="Expert Professionals" desc="Highly trained optometrists with years of experience." />
                <Feature icon={<Clock size={24} />} title="Convenient Scheduling" desc="Easy online booking with flexible appointment times." />
                <Feature icon={<Activity size={24} />} title="Advanced Technology" desc="State-of-the-art diagnostic equipment for accurate results." />
                <Feature icon={<Users size={24} />} title="Patient-Centered Care" desc="Personalized treatment plans tailored to your needs." />
              </div>
            </div>
            
            <div className="relative rounded-3xl overflow-hidden shadow-2xl aspect-square md:aspect-auto md:h-full group">
              <img 
                src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=1200" 
                alt="Optometrist examining patient" 
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=1200";
                }}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-indigo-900/90 via-indigo-900/40 to-transparent flex flex-col items-center justify-end p-10 text-center text-white">
                <div className="bg-white/20 p-4 rounded-full mb-6 backdrop-blur-md">
                   <Eye size={48} className="text-white" />
                </div>
                <h3 className="text-3xl font-bold mb-3">Clear Vision, Better Life</h3>
                <p className="text-indigo-100 text-lg">Your vision is our priority.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Our Services</h2>
            <p className="text-slate-600 text-lg">Comprehensive eye care solutions tailored to your needs.</p>
          </div>
          
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
            {services.map((service, i) => {
              const images = [
                "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=800",
                "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&q=80&w=800",
                "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&q=80&w=800",
                "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&q=80&w=800",
                "https://images.unsplash.com/photo-1509695507497-903c140c43b0?auto=format&fit=crop&q=80&w=800",
              ];
              return (
              <div key={service.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-md transition-shadow flex flex-col h-full group">
                <div className="h-40 overflow-hidden relative bg-slate-100">
                  <img 
                    src={images[i % images.length]} 
                    alt={service.name} 
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?auto=format&fit=crop&q=80&w=800";
                    }}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                  />
                </div>
                <div className="p-6 flex flex-col flex-grow">
                  <h3 className="text-lg font-bold text-slate-900 mb-2 leading-tight">{service.name}</h3>
                  <span className="text-xs font-medium text-slate-400 mb-3 flex items-center gap-1"><Clock size={12}/> {service.durationMinutes} minutes</span>
                  <p className="text-sm text-slate-600 mb-4 flex-grow">{service.description}</p>
                  <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-100">
                    <div className="text-lg font-bold text-indigo-600">₱ {service.price.toFixed(2)}</div>
                    <button 
                      onClick={() => navigate(`/booking?serviceId=${service.id}`)}
                      className="px-3 py-1.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-lg text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer"
                    >
                      Book <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            )})}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-indigo-600 rounded-lg">
                  <Eye className="w-5 h-5 text-white" />
                </div>
                <div className="font-bold text-lg leading-tight">
                  Sarceno-Villareal<br />
                  <span className="text-xs text-indigo-400 font-normal">Optical Clinic System</span>
                </div>
              </div>
              <p className="text-slate-400 text-sm mb-4">
                Providing comprehensive eye care examinations, personalized prescriptions, and high-quality optical eyewear.
              </p>
              <div className="text-xs text-slate-400">
                📍 Poblacion, Tabuc, Mambusao, Capiz
              </div>
            </div>

            <div>
              <h4 className="font-bold text-sm text-slate-200 uppercase tracking-wider mb-4">Clinic Hours</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li className="flex justify-between"><span>Monday - Friday:</span> <span className="text-white">8:30 AM - 5:00 PM</span></li>
                <li className="flex justify-between"><span>Saturday:</span> <span className="text-white">9:00 AM - 4:00 PM</span></li>
                <li className="flex justify-between"><span>Sunday:</span> <span className="text-amber-400">By Appointment</span></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-sm text-slate-200 uppercase tracking-wider mb-4">Quick Links</h4>
              <div className="flex flex-col space-y-2 text-sm text-slate-400">
                <button 
                  onClick={() => navigate('/booking')} 
                  className="text-left hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  → Book an Appointment
                </button>
                <button 
                  onClick={() => {
                    const el = document.getElementById('services');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }} 
                  className="text-left hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  → Optical Services
                </button>
                <button 
                  onClick={() => {
                    const el = document.getElementById('about');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }} 
                  className="text-left hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  → About the Clinic
                </button>
                <button 
                  onClick={() => navigate('/login')} 
                  className="text-left hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  → Patient Portal Login
                </button>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div>
              © {new Date().getFullYear()} Sarceno-Villareal Optical Clinic. All rights reserved.
            </div>
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
            >
              ↑ Back to Top
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

function CalendarIcon({size}: {size: number}) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>
  );
}

function Feature({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="flex gap-4">
      <div className="flex-shrink-0 w-12 h-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center">
        {icon}
      </div>
      <div>
        <h4 className="text-lg font-bold text-slate-900 mb-1">{title}</h4>
        <p className="text-slate-600">{desc}</p>
      </div>
    </div>
  );
}
