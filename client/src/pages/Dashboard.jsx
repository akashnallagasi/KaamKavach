import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import Layout from '../components/Layout';

export default function Dashboard({ user, onLogout }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/dashboard/summary');
      setSummary(res.data);
    } catch (err) {
      console.error('Failed to fetch dashboard summary:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

  const getInitials = (name) =>
    (name || 'W')
      .split(' ')
      .map((p) => p[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

  const maxWeeklyAmount = summary?.weeklyChart
    ? Math.max(...summary.weeklyChart.map((d) => d.amount), 100)
    : 100;

  const settledPercent =
    summary && summary.totalWagesEarned > 0
      ? Math.round((summary.totalPaymentsMade / summary.totalWagesEarned) * 100)
      : 0;

  return (
    <Layout title="Dashboard" user={user} onLogout={onLogout}>
      {/* Greeting + Quick Actions */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-headline text-display-lg-mobile lg:text-headline-lg text-light-on-surface">
            Welcome back, {user?.name?.split(' ')[0] || 'Rajesh'}!
          </h2>
          <p className="font-body text-body-lg text-light-on-surface-variant">
            Here is today's live summary across your {summary?.totalWorkers ?? 0} active workers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/workers"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">person_add</span>
            <span>Add Worker</span>
          </Link>
          <Link
            to="/attendance"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">fact_check</span>
            <span>Mark Attendance</span>
          </Link>
          <Link
            to="/payments"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-lg shadow-sm hover:bg-light-primary transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">currency_rupee</span>
            <span>Record Payment</span>
          </Link>
        </div>
      </section>

      {/* Prominent Voice Assistant Card */}
      <section className="rounded-xl bg-light-primary-container text-light-on-primary-container p-6 lg:p-8 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex flex-col gap-2 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-light-on-primary-container/15 w-fit">
            <span className="material-symbols-outlined text-label-lg text-success-container" aria-hidden="true">
              graphic_eq
            </span>
            <span className="font-label text-label-sm text-light-on-primary-container">
              Voice-First Assistant · తెలుగు / हिन्दी / English
            </span>
          </div>
          <h3 className="font-headline text-headline-lg text-light-on-primary-container">
            Ask KaamKavach
          </h3>
          <p className="font-body text-body-lg text-light-inverse-primary">
            Manage your workers and wages using your voice. Try asking: "How much money do I still owe Ravi?"
          </p>
        </div>
        <Link
          to="/voice"
          className="inline-flex items-center justify-center gap-3 min-h-[56px] px-7 py-3.5 rounded-full bg-success text-on-success font-label text-title-md shadow-sm hover:bg-light-secondary transition-colors duration-state-change shrink-0"
        >
          <span
            className="material-symbols-outlined text-headline-md"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            mic
          </span>
          <span>Tap to Speak</span>
        </Link>
      </section>

      {loading ? (
        <div className="py-12 text-center font-body text-body-lg text-light-on-surface-variant">
          Loading dashboard data...
        </div>
      ) : (
        <>
          {/* 4 Financial Summary Cards */}
          <section aria-label="Financial summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 shadow-sm flex flex-col justify-between gap-3">
              <header className="flex items-center justify-between gap-2">
                <span className="font-label text-label-lg text-light-on-surface-variant">Total Workers</span>
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-surface-container text-light-primary-container">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">group</span>
                </span>
              </header>
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
                  {summary?.totalWorkers ?? 0}
                </p>
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {summary?.presentToday ?? 0} present today
                </span>
              </div>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 shadow-sm flex flex-col justify-between gap-3">
              <header className="flex items-center justify-between gap-2">
                <span className="font-label text-label-lg text-light-on-surface-variant">Total Wages Earned</span>
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-success-container text-on-success-container">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">account_balance_wallet</span>
                </span>
              </header>
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
                  {formatINR(summary?.totalWagesEarned)}
                </p>
                <span className="font-label text-label-sm text-success">Confirmed</span>
              </div>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 shadow-sm flex flex-col justify-between gap-3">
              <header className="flex items-center justify-between gap-2">
                <span className="font-label text-label-lg text-light-on-surface-variant">Payments Made</span>
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-success-container text-on-success-container">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">check_circle</span>
                </span>
              </header>
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-headline text-display-lg-mobile text-success tabular-nums">
                  {formatINR(summary?.totalPaymentsMade)}
                </p>
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {settledPercent}% settled
                </span>
              </div>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 shadow-sm flex flex-col justify-between gap-3">
              <header className="flex items-center justify-between gap-2">
                <span className="font-label text-label-lg text-light-on-surface-variant">Outstanding Wages</span>
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-warning-container text-on-warning-container">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">schedule</span>
                </span>
              </header>
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-headline text-display-lg-mobile text-warning tabular-nums">
                  {formatINR(summary?.totalOutstanding)}
                </p>
                <span className="font-label text-label-sm text-warning">
                  {summary?.workersDueCount ?? 0} workers due
                </span>
              </div>
            </article>
          </section>

          {/* Weekly Earnings Chart + Pending Payment Overview */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {/* Weekly Earnings Chart */}
            <div className="lg:col-span-2 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col justify-between gap-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Weekly Earnings Overview
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Daily wage accruals across all active workers (Last 7 days)
                  </p>
                </div>
                <span className="font-label text-label-lg text-success tabular-nums">
                  {formatINR(summary?.weeklyTotal)} this week
                </span>
              </div>

              <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4 border-b border-light-surface-container-high pb-3">
                {(summary?.weeklyChart || []).map((item, idx) => {
                  const pct = Math.max(12, Math.round((item.amount / maxWeeklyAmount) * 100));
                  const isToday = idx === (summary?.weeklyChart?.length || 0) - 1;
                  return (
                    <div key={item.date} className="flex flex-col items-center gap-2 h-full justify-end">
                      <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                        {item.amount >= 1000 ? `₹${(item.amount / 1000).toFixed(1)}k` : `₹${item.amount}`}
                      </span>
                      <div
                        className={`w-full max-w-[40px] rounded-t-md transition-all ${
                          isToday ? 'bg-success' : item.amount > 0 ? 'bg-light-primary-container' : 'bg-light-surface-container-high'
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                      <span className="font-label text-label-sm text-light-on-surface-variant">{item.day}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pending Payment Overview */}
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-headline-md text-light-on-surface">Pending Payments</h3>
                <Link to="/payments" className="font-label text-label-lg text-light-primary-container hover:underline">
                  View all
                </Link>
              </div>
              <div className="flex flex-col gap-3">
                {(summary?.workerSummaries || [])
                  .filter((w) => w.outstandingBalance > 0)
                  .slice(0, 3)
                  .map((w) => (
                    <div key={w._id} className="flex items-center justify-between p-3 rounded-md bg-light-surface-container-low">
                      <div>
                        <p className="font-title text-title-md text-light-on-surface">{w.name}</p>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          {w.workType} · {w.confirmedDays} days
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-title text-title-md text-warning tabular-nums">
                          {formatINR(w.outstandingBalance)}
                        </p>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                          <span className="material-symbols-outlined text-label-sm" aria-hidden="true">schedule</span>
                          <span>Due</span>
                        </span>
                      </div>
                    </div>
                  ))}
                {(summary?.workerSummaries || []).filter((w) => w.outstandingBalance > 0).length === 0 && (
                  <p className="font-body text-body-md text-light-on-surface-variant py-6 text-center">
                    All worker wages are fully settled!
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Worker Overview & Recent Activity */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Worker Overview */}
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-headline-md text-light-on-surface">Worker Overview</h3>
                <Link to="/workers" className="font-label text-label-lg text-light-primary-container hover:underline">
                  Manage workers
                </Link>
              </div>
              <div className="divide-y divide-light-surface-container-high">
                {(summary?.workerSummaries || []).slice(0, 4).map((w) => (
                  <Link
                    key={w._id}
                    to={`/workers/${w._id}`}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-light-surface-container-low/60 px-2 rounded-md transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-full bg-light-surface-container text-light-primary-container flex items-center justify-center font-label text-label-lg">
                        {getInitials(w.name)}
                      </span>
                      <div>
                        <p className="font-title text-title-md text-light-on-surface">{w.name}</p>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          {w.workType} · ₹{w.dailyWage}/day
                        </p>
                      </div>
                    </div>
                    {w.todayStatus === 'Present' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                        <span className="material-symbols-outlined text-label-sm">check_circle</span>
                        <span>Present</span>
                      </span>
                    ) : w.todayStatus === 'Half-day' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                        <span className="material-symbols-outlined text-label-sm">timelapse</span>
                        <span>Half-day</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-sm">
                        <span>{w.todayStatus}</span>
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4">
              <h3 className="font-headline text-headline-md text-light-on-surface">Recent Activity</h3>
              <div className="flex flex-col gap-4">
                {(summary?.recentActivity || []).map((act) => (
                  <div key={act._id} className="flex items-start gap-3">
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        act.type === 'payment'
                          ? 'bg-success-container text-on-success-container'
                          : act.type === 'voice'
                          ? 'bg-light-surface-container text-light-primary-container'
                          : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-title-md">
                        {act.type === 'payment' ? 'payments' : act.type === 'voice' ? 'mic' : 'schedule'}
                      </span>
                    </span>
                    <div className="flex-1">
                      <p className="font-title text-title-md text-light-on-surface">{act.title}</p>
                      <p className="font-body text-body-md text-light-on-surface-variant">{act.description}</p>
                    </div>
                  </div>
                ))}
                {(summary?.recentActivity || []).length === 0 && (
                  <p className="font-body text-body-md text-light-on-surface-variant py-6 text-center">
                    No recent activity yet.
                  </p>
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </Layout>
  );
}
