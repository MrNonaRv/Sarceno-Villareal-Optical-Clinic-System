import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, LogOut, Calendar, LayoutDashboard, Menu, X, User, ChevronRight } from 'lucide-react';
import { useAuth } from '../lib/auth';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  const scrollToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (location.pathname !== '/') {
      navigate(`/#${sectionId}`);
    } else {
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <nav className="bg-white/95 backdrop-blur-md shadow-xs border-b border-slate-200/80 sticky top-0 z-50 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center">
            <Link 
              to="/" 
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 group"
            >
              <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-xs group-hover:bg-indigo-700 transition-colors">
                <Eye size={20} />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-base sm:text-lg text-slate-900 tracking-tight leading-tight">
                  Sarceno-Villareal
                </span>
                <span className="text-[11px] font-semibold text-indigo-600 tracking-wider uppercase">
                  Optical Clinic
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-4 sm:gap-6">
            <button 
              onClick={() => scrollToSection('services')}
              className="text-sm font-medium text-slate-600 hover:text-indigo-600 cursor-pointer transition-colors"
            >
              Services
            </button>
            <button 
              onClick={() => scrollToSection('about')}
              className="text-sm font-medium text-slate-600 hover:text-indigo-600 cursor-pointer transition-colors"
            >
              About
            </button>
            <Link 
              to="/booking"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Calendar size={16} />
              <span>Book Appointment</span>
            </Link>

            {!user ? (
              <Link 
                to="/login" 
                className="text-sm font-medium text-white bg-indigo-600 px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-xs"
              >
                <LogOut size={16} className="rotate-180" />
                <span>Login</span>
              </Link>
            ) : (
              <>
                {!isAdmin && (
                  <Link to="/patient-dashboard" className="text-sm font-medium text-slate-600 hover:text-indigo-600 flex items-center gap-1.5">
                    <Calendar size={18} />
                    <span>My Appointments</span>
                  </Link>
                )}
                {isAdmin && (
                  <Link to="/admin" className="text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1">
                    <LayoutDashboard size={14} />
                    <span>Admin Portal</span>
                  </Link>
                )}
                <div className="flex items-center gap-3 ml-2 border-l pl-4 border-slate-200">
                  <span className="text-sm font-medium text-slate-700">
                    {user.firstName} {user.lastName}
                  </span>
                  <button 
                    onClick={handleLogout}
                    className="text-sm font-medium text-slate-500 hover:text-red-600 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut size={18} />
                    <span>Logout</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Mobile Menu Button - Touch Optimized (min 44px) */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="min-h-[44px] min-w-[44px] p-2.5 rounded-xl text-slate-700 hover:text-indigo-600 hover:bg-slate-100 focus:outline-none flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile dropdown sheet */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-2 shadow-xl animate-in slide-in-from-top-2 duration-150">
          <button 
            onClick={() => scrollToSection('services')}
            className="w-full text-left py-3 px-3 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-indigo-600 flex items-center justify-between"
          >
            <span>Services</span>
            <ChevronRight size={16} className="text-slate-400" />
          </button>
          <button 
            onClick={() => scrollToSection('about')}
            className="w-full text-left py-3 px-3 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-indigo-600 flex items-center justify-between"
          >
            <span>About Clinic</span>
            <ChevronRight size={16} className="text-slate-400" />
          </button>
          <Link 
            to="/booking"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-3 px-3 rounded-lg text-sm font-semibold text-indigo-600 bg-indigo-50/70 hover:bg-indigo-100 flex items-center justify-between"
          >
            <span className="flex items-center gap-2">
              <Calendar size={18} />
              <span>Book Appointment</span>
            </span>
            <ChevronRight size={16} className="text-indigo-400" />
          </Link>

          {!user ? (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <Link 
                to="/login" 
                onClick={() => setMobileMenuOpen(false)}
                className="w-full min-h-[44px] flex items-center justify-center text-center py-2.5 px-4 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-xs"
              >
                Login to Portal
              </Link>
              <Link 
                to="/register" 
                onClick={() => setMobileMenuOpen(false)}
                className="w-full min-h-[44px] flex items-center justify-center text-center py-2.5 px-4 bg-slate-50 text-slate-700 font-semibold rounded-xl border border-slate-200 hover:bg-slate-100 transition-colors text-sm"
              >
                Register as New Patient
              </Link>
            </div>
          ) : (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm">
                  {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                </div>
                <div className="overflow-hidden">
                  <div className="text-xs text-slate-400 font-medium">Logged in as</div>
                  <div className="text-sm font-bold text-slate-800 truncate">{user.firstName} {user.lastName}</div>
                  <div className="text-xs text-slate-500 truncate">{user.email}</div>
                </div>
              </div>

              {!isAdmin && (
                <Link 
                  to="/patient-dashboard" 
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full min-h-[44px] py-2.5 px-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-indigo-600 flex items-center gap-2"
                >
                  <Calendar size={18} className="text-indigo-600" />
                  <span>My Appointments & History</span>
                </Link>
              )}
              {isAdmin && (
                <Link 
                  to="/admin" 
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full min-h-[44px] py-2.5 px-3 rounded-lg text-sm font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 flex items-center gap-2"
                >
                  <LayoutDashboard size={18} />
                  <span>Admin Portal (/admin)</span>
                </Link>
              )}
              <button 
                onClick={handleLogout}
                className="w-full min-h-[44px] text-left py-2.5 px-3 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
              >
                <LogOut size={18} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
