import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api';
import Layout from '../components/Layout';

export default function WorkerProfile({ user, onLogout }) {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, [id]);

  const fetchProfile = async () => {
    try {
      const res = await api.get(`/workers/${id}`);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Worker Profile" user={user} onLogout={onLogout}>
        <div className="py-12 text-center font-body text-body-lg text-light-on-surface-variant">
          Loading worker profile...
        </div>
      </Layout>
    );
  }

  if (!data) {
    return (
      <Layout title="Worker Profile" user={user} onLogout={onLogout}>
        <div className="py-12 text-center">
          <p className="font-body text-body-lg text-light-on-surface-variant">Worker not found.</p>
          <Link to="/workers" className="text-light-primary-container font-label hover:underline mt-2 inline-block">
            Back to Workers
          </Link>
        </div>
      </Layout>
    );
  }

  const { worker, balance, attendance, payments, advances, deductions } = data;
  const formatINR = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;

  return (
    <Layout title={worker.name} user={user} onLogout={onLogout}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            to="/workers"
            className="w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-center hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-headline text-headline-lg text-light-on-surface">{worker.name}</h2>
              {worker.isDemo && (
                <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-sm">
                  Demo Worker
                </span>
              )}
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {worker.workType} · {formatINR(worker.dailyWage)}/day {worker.phone ? `· ${worker.phone}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to={`/attendance?workerId=${worker._id}`}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-lg"
          >
            <span className="material-symbols-outlined text-title-md">event_available</span>
            <span>Mark Attendance</span>
          </Link>
          <Link
            to={`/payments?workerId=${worker._id}`}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-lg"
          >
            <span className="material-symbols-outlined text-title-md">payments</span>
            <span>Pay {formatINR(balance.outstandingBalance)}</span>
          </Link>
        </div>
      </div>

      {/* Wage Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 shadow-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">Confirmed Days</span>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums mt-1">
            {balance.confirmedDays} days
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 shadow-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">Total Earnings</span>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums mt-1">
            {formatINR(balance.totalEarnings)}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 shadow-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">Payments Made</span>
          <p className="font-headline text-headline-lg text-success tabular-nums mt-1">
            {formatINR(balance.totalPayments)}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 shadow-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">Advances & Deductions</span>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums mt-1">
            {formatINR(balance.totalAdvances + balance.totalDeductions)}
          </p>
        </div>
        <div className="col-span-2 lg:col-span-1 bg-warning-container/40 border border-warning/30 rounded-lg p-5 shadow-sm">
          <span className="font-label text-label-sm text-on-warning-container">Outstanding Balance</span>
          <p className="font-headline text-headline-lg text-warning tabular-nums mt-1">
            {formatINR(balance.outstandingBalance)}
          </p>
        </div>
      </section>

      {/* Attendance History & Payment History */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4">
          <h3 className="font-headline text-headline-md text-light-on-surface">Attendance History</h3>
          <div className="divide-y divide-light-surface-container-high max-h-96 overflow-y-auto">
            {attendance.length === 0 ? (
              <p className="text-light-on-surface-variant py-4">No attendance records yet.</p>
            ) : (
              attendance.map((a) => (
                <div key={a._id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="font-title text-title-md text-light-on-surface tabular-nums">{a.date}</p>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {a.hoursWorked} hrs {a.overtimeHours > 0 ? `(+${a.overtimeHours}h OT)` : ''}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full font-label text-label-sm ${
                      a.status === 'Present'
                        ? 'bg-success-container text-on-success-container'
                        : a.status === 'Half-day'
                        ? 'bg-warning-container text-on-warning-container'
                        : 'bg-light-error-container text-light-on-error-container'
                    }`}
                  >
                    {a.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4">
          <h3 className="font-headline text-headline-md text-light-on-surface">Payments, Advances & Deductions</h3>
          <div className="divide-y divide-light-surface-container-high max-h-96 overflow-y-auto">
            {payments.length === 0 && advances.length === 0 && deductions.length === 0 ? (
              <p className="text-light-on-surface-variant py-4">No transactions recorded yet.</p>
            ) : (
              <>
                {payments.map((p) => (
                  <div key={p._id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="font-title text-title-md text-light-on-surface">Payment ({p.method})</p>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {p.date} {p.notes ? `· ${p.notes}` : ''}
                      </p>
                    </div>
                    <span className="font-title text-title-md text-success tabular-nums">
                      +{formatINR(p.amount)}
                    </span>
                  </div>
                ))}
                {advances.map((adv) => (
                  <div key={adv._id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="font-title text-title-md text-light-on-surface">Advance</p>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {adv.date} {adv.notes ? `· ${adv.notes}` : ''}
                      </p>
                    </div>
                    <span className="font-title text-title-md text-warning tabular-nums">
                      -{formatINR(adv.amount)}
                    </span>
                  </div>
                ))}
                {deductions.map((ded) => (
                  <div key={ded._id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="font-title text-title-md text-light-on-surface">Deduction: {ded.reason}</p>
                      <p className="font-body text-body-md text-light-on-surface-variant">{ded.date}</p>
                    </div>
                    <span className="font-title text-title-md text-light-error tabular-nums">
                      -{formatINR(ded.amount)}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
}
