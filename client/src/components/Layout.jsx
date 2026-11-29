import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

export default function Layout({ title, user, onLogout, children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { path: '/workers', label: 'Workers', icon: 'group' },
    { path: '/attendance', label: 'Attendance', icon: 'event_available' },
    { path: '/payments', label: 'Payments', icon: 'payments' },
    { path: '/voice', label: 'Voice Assistant', icon: 'mic' },
    { path: '/reports', label: 'Reports', icon: 'bar_chart' },
    { path: '/settings', label: 'Settings', icon: 'settings' },
  ];

  const initials = (user?.name || 'RK')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/workers?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 min-h-screen bg-light-primary-container text-light-on-primary-container justify-between p-5 sticky top-0 h-screen">
        <div className="flex flex-col gap-8">
          {/* Brand Mark */}
          <Link to="/dashboard" className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-md bg-success flex items-center justify-center text-on-success shrink-0">
              <span
                className="material-symbols-outlined text-headline-md"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                shield_person
              </span>
            </div>
            <div>
              <p className="font-headline text-title-lg text-light-on-primary-container leading-tight">
                KaamKavach
              </p>
              <p className="font-label text-label-sm text-light-inverse-primary">
                Every Workday Counts
              </p>
            </div>
          </Link>

          {/* Navigation */}
          <nav aria-label="Main navigation" className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-md font-label text-label-lg transition-colors duration-state-change ${
                    active
                      ? 'bg-light-on-primary-container/15 text-light-on-primary-container'
                      : 'text-light-inverse-primary hover:bg-light-on-primary-container/10 hover:text-light-on-primary-container'
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-title-lg"
                    style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Language & Logout */}
        <div className="flex flex-col gap-3">
          <div className="rounded-md bg-light-on-primary-container/10 p-3.5 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-inverse-primary">
                Voice Languages
              </span>
              <span className="material-symbols-outlined text-title-md text-success-container" aria-hidden="true">
                translate
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-primary-container">
              తెలుగు · हिन्दी · English
            </p>
          </div>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-md text-light-inverse-primary hover:bg-light-on-primary-container/10 hover:text-light-on-primary-container font-label text-label-md transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">logout</span>
              <span>Logout</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen pb-24 lg:pb-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-light-surface-container-lowest border-b border-light-outline-variant px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="lg:hidden w-9 h-9 rounded-md bg-light-primary-container text-light-on-primary-container flex items-center justify-center"
            >
              <span
                className="material-symbols-outlined text-title-lg"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                shield_person
              </span>
            </Link>
            <h1 className="font-headline text-headline-md text-light-on-surface">{title}</h1>
          </div>

          <div className="flex items-center gap-3">
            <form onSubmit={handleGlobalSearch} className="hidden md:flex items-center relative w-64">
              <span
                className="material-symbols-outlined text-title-md text-light-outline absolute left-3 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search workers..."
                className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:outline-none focus:border-light-primary-container focus:ring-1 focus:ring-light-primary-container"
              />
            </form>

            <Link
              to="/voice"
              className="hidden sm:inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-full bg-success text-on-success font-label text-label-lg hover:bg-light-secondary transition-colors duration-state-change"
            >
              <span
                className="material-symbols-outlined text-title-md"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                mic
              </span>
              <span>Ask Voice</span>
            </Link>

            <Link to="/settings" className="flex items-center gap-2.5 pl-1">
              <div className="w-10 h-10 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-label text-label-lg">
                {initials}
              </div>
              <div className="hidden xl:block">
                <p className="font-label text-label-lg text-light-on-surface leading-tight">
                  {user?.name || 'Rajesh Kumar'}
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  {user?.role || 'Site Contractor'}
                </p>
              </div>
            </Link>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto p-4 lg:p-8 flex flex-col gap-6">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-light-surface-container-lowest border-t border-light-outline-variant px-2 flex items-center justify-around"
      >
        <Link
          to="/dashboard"
          className={`flex flex-col items-center gap-0.5 font-label text-label-sm ${
            location.pathname === '/dashboard' ? 'text-light-primary-container' : 'text-light-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">dashboard</span>
          <span>Home</span>
        </Link>
        <Link
          to="/workers"
          className={`flex flex-col items-center gap-0.5 font-label text-label-sm ${
            location.pathname === '/workers' ? 'text-light-primary-container' : 'text-light-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">group</span>
          <span>Workers</span>
        </Link>
        <Link
          to="/voice"
          aria-label="Voice Assistant"
          className={`flex items-center justify-center w-12 h-12 -mt-5 rounded-full bg-success text-on-success shadow-md ${
            location.pathname === '/voice' ? 'ring-4 ring-success-container' : ''
          }`}
        >
          <span
            className="material-symbols-outlined text-headline-md"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            mic
          </span>
        </Link>
        <Link
          to="/attendance"
          className={`flex flex-col items-center gap-0.5 font-label text-label-sm ${
            location.pathname === '/attendance' ? 'text-light-primary-container' : 'text-light-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">event_available</span>
          <span>Attend</span>
        </Link>
        <Link
          to="/payments"
          className={`flex flex-col items-center gap-0.5 font-label text-label-sm ${
            location.pathname === '/payments' ? 'text-light-primary-container' : 'text-light-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">payments</span>
          <span>Pay</span>
        </Link>
      </nav>
    </div>
  );
}
