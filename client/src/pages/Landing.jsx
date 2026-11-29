import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';

export default function Landing({ onAuthSuccess }) {
  const navigate = useNavigate();

  const handleDemoLogin = async () => {
    try {
      const res = await api.post('/auth/demo-login');
      onAuthSuccess(res.data.token, res.data.user);
      navigate('/dashboard');
    } catch (err) {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-30 h-16 bg-light-surface-container-lowest/95 backdrop-blur border-b border-light-outline-variant px-4 lg:px-12 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-light-primary-container flex items-center justify-center text-light-on-primary-container">
            <span className="material-symbols-outlined text-headline-md" style={{ fontVariationSettings: "'FILL' 1" }}>
              shield_person
            </span>
          </div>
          <div>
            <span className="font-headline text-title-lg text-light-on-surface block leading-none">
              KaamKavach
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Every Workday Counts
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="px-4 py-2 rounded-md font-label text-label-lg text-light-on-surface hover:bg-light-surface-container transition-colors"
          >
            Log in
          </Link>
          <Link
            to="/register"
            className="px-5 py-2.5 rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-lg shadow-sm hover:bg-light-primary transition-colors"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="max-w-7xl mx-auto px-4 lg:px-12 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-success-container text-on-success-container w-fit">
              <span className="material-symbols-outlined text-title-md" style={{ fontVariationSettings: "'FILL' 1" }}>
                mic
              </span>
              <span className="font-label text-label-sm">
                Voice-First Livelihood & Wage Diary · తెలుగు · हिन्दी · English
              </span>
            </div>

            <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-light-on-surface">
              Your Work. Your Wages. Your Voice.
            </h1>

            <p className="font-body text-body-lg text-light-on-surface-variant max-w-2xl">
              <strong>Every Workday Counts. Every Rupee Matters.</strong> KaamKavach empowers
              daily-wage workers, construction crews, housekeeping staff, and small contractors
              to track attendance, calculate overtime, log payments, and check balances using natural speech.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={handleDemoLogin}
                className="inline-flex items-center justify-center gap-2.5 min-h-[52px] px-7 py-3.5 rounded-full bg-success text-on-success font-label text-title-md shadow-sm hover:bg-light-secondary transition-colors"
              >
                <span className="material-symbols-outlined text-headline-md" style={{ fontVariationSettings: "'FILL' 1" }}>
                  play_circle
                </span>
                <span>Launch Instant Demo</span>
              </button>
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3.5 rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-lg shadow-sm hover:bg-light-primary transition-colors"
              >
                <span>Create Free Account</span>
                <span className="material-symbols-outlined text-title-md">arrow_forward</span>
              </Link>
            </div>
          </div>

          {/* Interactive Voice Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-xl bg-light-primary-container text-light-on-primary-container p-6 lg:p-8 shadow-md flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-success-container uppercase tracking-wider">
                  Voice Assistant Demo
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-light-on-primary-container/15 font-label text-label-sm">
                  EN · HI · TE
                </span>
              </div>

              <div className="p-4 rounded-lg bg-light-on-primary-container/10 flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-success text-on-success flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
                    mic
                  </span>
                </div>
                <p className="font-body text-body-lg italic">
                  "How much money do I still owe Ravi?"
                </p>
              </div>

              <div className="bg-light-surface-container-lowest text-light-on-surface rounded-lg p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md">Ravi's Wage Summary</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                    Due
                  </span>
                </div>
                <p className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
                  ₹5,000
                </p>
                <div className="text-body-md text-light-on-surface-variant flex justify-between pt-2 border-t border-light-surface-container-high">
                  <span>Earned (10 days × ₹700)</span>
                  <span className="font-title text-light-on-surface">₹7,000</span>
                </div>
                <div className="text-body-md text-light-on-surface-variant flex justify-between">
                  <span>Payments Made</span>
                  <span className="font-title text-success">₹2,000</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="bg-light-surface-container-low border-t border-light-outline-variant py-14 px-4 lg:px-12">
          <div className="max-w-7xl mx-auto flex flex-col gap-8">
            <div className="text-center max-w-2xl mx-auto">
              <h2 className="font-headline text-headline-lg text-light-on-surface">
                Built for Bharat's Workforce
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant mt-2">
                Simple, transparent, and voice-first tools that replace messy paper notebooks.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-3">
                <div className="w-11 h-11 rounded-md bg-success-container text-on-success-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-lg">record_voice_over</span>
                </div>
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  Multilingual Voice Diary
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Speak naturally in Telugu, Hindi, or English to mark attendance, log payments, or ask wage balances—with spoken answers.
                </p>
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-3">
                <div className="w-11 h-11 rounded-md bg-light-surface-container text-light-primary-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-lg">calculate</span>
                </div>
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  Automatic Wage Engine
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Accurately calculates full days, half-days, overtime hours, advances, deductions, and partial payments in real time.
                </p>
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-3">
                <div className="w-11 h-11 rounded-md bg-warning-container text-on-warning-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-lg">verified_user</span>
                </div>
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  Transparent Ledger
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Zero confusion between contractors and workers. Every rupee earned, paid, or advanced is securely stored and auditable.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
