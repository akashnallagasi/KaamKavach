import React, { useEffect, useState } from 'react';
import api from '../api';
import Layout from '../components/Layout';

export function Reports({ user, onLogout }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/summary')
      .then((res) => setSummary(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const formatINR = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;

  return (
    <Layout title="Reports" user={user} onLogout={onLogout}>
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-md text-light-on-surface">Wage & Payment Summary Report</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Worker-wise breakdown of confirmed workdays, earnings, payments, and balances
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-lg"
        >
          <span className="material-symbols-outlined text-title-md">print</span>
          <span>Print / Save PDF</span>
        </button>
      </section>

      {loading ? (
        <p className="py-8 text-center text-light-on-surface-variant">Generating report...</p>
      ) : (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 shadow-sm">
              <span className="font-label text-label-sm text-light-on-surface-variant">Total Wages Earned</span>
              <p className="font-headline text-headline-lg text-light-on-surface tabular-nums mt-1">
                {formatINR(summary?.totalWagesEarned)}
              </p>
            </div>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 shadow-sm">
              <span className="font-label text-label-sm text-light-on-surface-variant">Total Payments Made</span>
              <p className="font-headline text-headline-lg text-success tabular-nums mt-1">
                {formatINR(summary?.totalPaymentsMade)}
              </p>
            </div>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 shadow-sm">
              <span className="font-label text-label-sm text-light-on-surface-variant">Total Outstanding</span>
              <p className="font-headline text-headline-lg text-warning tabular-nums mt-1">
                {formatINR(summary?.totalOutstanding)}
              </p>
            </div>
          </section>

          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant">Worker</th>
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant">Work Type</th>
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant text-right">Days</th>
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant text-right">Earned</th>
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant text-right">Paid</th>
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant text-right">Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-surface-container-high">
                {(summary?.workerSummaries || []).map((w) => (
                  <tr key={w._id} className="hover:bg-light-surface-container-low">
                    <td className="px-5 py-4 font-title text-title-md text-light-on-surface">{w.name}</td>
                    <td className="px-5 py-4 font-body text-body-md text-light-on-surface-variant">{w.workType}</td>
                    <td className="px-5 py-4 font-body text-body-md text-right tabular-nums">{w.confirmedDays}</td>
                    <td className="px-5 py-4 font-title text-title-md text-right tabular-nums">
                      {formatINR(w.totalEarnings)}
                    </td>
                    <td className="px-5 py-4 font-title text-title-md text-success text-right tabular-nums">
                      {formatINR(w.totalPayments)}
                    </td>
                    <td className="px-5 py-4 font-title text-title-md text-warning text-right tabular-nums">
                      {formatINR(w.outstandingBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Layout>
  );
}

export function Settings({ user, onUserUpdate, onLogout }) {
  const [name, setName] = useState(user?.name || '');
  const [role, setRole] = useState(user?.role || 'Site Contractor');
  const [languagePreference, setLanguagePreference] = useState(user?.languagePreference || 'en-IN');
  const [statusMsg, setStatusMsg] = useState('');
  const [dbHealth, setDbHealth] = useState(null);

  useEffect(() => {
    api.get('/health').then((res) => setDbHealth(res.data)).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    try {
      const res = await api.put('/auth/me', { name, role, languagePreference });
      onUserUpdate(res.data.user);
      setStatusMsg('Settings updated successfully.');
    } catch (err) {
      setStatusMsg('Failed to update settings.');
    }
  };

  const handleSeedDemo = async () => {
    try {
      const res = await api.post('/demo/seed');
      setStatusMsg(res.data.message);
    } catch (err) {
      setStatusMsg('Could not seed demo data.');
    }
  };

  return (
    <Layout title="Settings" user={user} onLogout={onLogout}>
      <div className="max-w-2xl flex flex-col gap-6">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-5">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">Profile & Preferences</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Manage your account and default voice assistant language
            </p>
          </div>

          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface">Full name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface">Role</span>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface">Default Voice Language</span>
              <select
                value={languagePreference}
                onChange={(e) => setLanguagePreference(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface"
              >
                <option value="en-IN">English (India)</option>
                <option value="hi-IN">हिन्दी (Hindi)</option>
                <option value="te-IN">తెలుగు (Telugu)</option>
              </select>
            </label>

            <button
              type="submit"
              className="w-fit min-h-[44px] px-6 py-2.5 rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-lg"
            >
              Save Settings
            </button>

            {statusMsg && (
              <p className="font-label text-label-md text-success bg-success-container/60 px-3.5 py-2 rounded-md">
                {statusMsg}
              </p>
            )}
          </form>
        </div>

        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex items-center justify-between gap-4">
          <div>
            <h3 className="font-headline text-title-lg text-light-on-surface">Database Connection</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Active storage: <strong>{dbHealth?.databaseMode || 'Checking...'}</strong>
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm ${
              dbHealth?.mongodbConnected
                ? 'bg-success-container text-on-success-container'
                : 'bg-warning-container text-on-warning-container'
            }`}
          >
            <span className="material-symbols-outlined text-label-sm">
              {dbHealth?.mongodbConnected ? 'cloud_done' : 'storage'}
            </span>
            <span>{dbHealth?.mongodbConnected ? 'MongoDB Atlas Active' : 'Local Fallback'}</span>
          </span>
        </div>

        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-headline text-title-lg text-light-on-surface">Demo Data</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Seed sample workers (including Ravi Kumar with ₹700/day, 10 days, ₹2,000 paid)
            </p>
          </div>
          <button
            type="button"
            onClick={handleSeedDemo}
            className="min-h-[44px] px-4 py-2 rounded-md bg-success-container text-on-success-container font-label text-label-lg shrink-0"
          >
            Seed Demo Data
          </button>
        </div>

        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex items-center justify-between">
          <div>
            <h3 className="font-headline text-title-lg text-light-on-surface">Sign Out</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Log out from {user?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] px-5 py-2 rounded-md bg-light-error-container text-light-on-error-container font-label text-label-lg"
          >
            Logout
          </button>
        </div>
      </div>
    </Layout>
  );
}
