import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, LogOut, Calendar, LayoutDashboard, Menu, X, User } from 'lucide-react';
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
    <nav className="bg-white shadow-sm border-b sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link 
              to="/" 
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2"
            >
              <div className="bg-indigo-600 p-1.5 rounded-full text-white">
                <Eye size={20} />
              </div>
              <span className="font-semibold text-lg text-slate-800 hidden sm:block">
                Sarceno-Villareal Optical Clinic
              </span>
              <span className="font-semibold text-lg text-slate-800 sm:hidden">
                SV Optical
              </span>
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
                className="text-sm font-medium text-white bg-indigo-600 px-4 py-2 rounded-md hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-sm"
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
                  <Link to="/admin" className="text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-md flex items-center gap-1">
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

          {/* Mobile Menu Button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:text-indigo-600 hover:bg-slate-100 focus:outline-none"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 pt-2 pb-4 space-y-3 shadow-lg">
          <button 
            onClick={() => scrollToSection('services')}
            className="w-full text-left py-2 text-sm font-medium text-slate-600 hover:text-indigo-600"
          >
            Services
          </button>
          <button 
            onClick={() => scrollToSection('about')}
            className="w-full text-left py-2 text-sm font-medium text-slate-600 hover:text-indigo-600"
          >
            About
          </button>
          <Link 
            to="/booking"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Book Appointment
          </Link>

          {!user ? (
            <Link 
              to="/login" 
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full text-center py-2.5 px-4 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Login
            </Link>
          ) : (
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="text-xs text-slate-400">
                Signed in as <span className="font-semibold text-slate-700">{user.firstName} {user.lastName}</span>
              </div>
              {!isAdmin && (
                <Link 
                  to="/patient-dashboard" 
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 text-sm font-medium text-slate-700 hover:text-indigo-600 flex items-center gap-2"
                >
                  <Calendar size={18} />
                  <span>My Appointments</span>
                </Link>
              )}
              {isAdmin && (
                <Link 
                  to="/admin" 
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 text-sm font-medium text-indigo-700 hover:text-indigo-800 flex items-center gap-2 font-semibold"
                >
                  <LayoutDashboard size={18} />
                  <span>Admin Portal (/admin)</span>
                </Link>
              )}
              <button 
                onClick={handleLogout}
                className="w-full text-left py-2 text-sm font-medium text-red-600 hover:text-red-700 flex items-center gap-2"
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
