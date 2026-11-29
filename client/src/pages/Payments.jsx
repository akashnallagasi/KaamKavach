import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api';
import Layout from '../components/Layout';

export default function Payments({ user, onLogout }) {
  const [searchParams] = useSearchParams();
  const [workers, setWorkers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [advances, setAdvances] = useState([]);
  const [deductions, setDeductions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [txMode, setTxMode] = useState('payment'); // 'payment' | 'advance' | 'deduction'
  const [workerId, setWorkerId] = useState(searchParams.get('workerId') || '');
  const [amount, setAmount] = useState(searchParams.get('amount') || '');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [method, setMethod] = useState('UPI');
  const [notes, setNotes] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      const [wRes, pRes, aRes, dRes] = await Promise.all([
        api.get('/workers'),
        api.get('/payments'),
        api.get('/advances'),
        api.get('/deductions'),
      ]);
      const wList = wRes.data.workers || [];
      setWorkers(wList);
      if (!workerId && wList.length > 0) setWorkerId(wList[0]._id);
      setPayments(pRes.data.payments || []);
      setAdvances(aRes.data.advances || []);
      setDeductions(dRes.data.deductions || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSavedMsg('');
    if (!workerId || !amount || Number(amount) <= 0) return;

    try {
      if (txMode === 'payment') {
        await api.post('/payments', {
          workerId,
          amount: Number(amount),
          date,
          method,
          notes,
        });
        setSavedMsg('Payment recorded and worker balance updated.');
      } else if (txMode === 'advance') {
        await api.post('/advances', {
          workerId,
          amount: Number(amount),
          date,
          notes,
        });
        setSavedMsg('Advance recorded and deducted from remaining balance.');
      } else {
        await api.post('/deductions', {
          workerId,
          amount: Number(amount),
          date,
          reason: notes || 'Wage deduction',
        });
        setSavedMsg('Deduction recorded and balance updated.');
      }
      setAmount('');
      setNotes('');
      fetchAll();
    } catch (err) {
      alert(err.response?.data?.error || 'Could not record transaction.');
    }
  };

  const totalPaid = payments
    .filter((p) => p.status !== 'Pending')
    .reduce((s, p) => s + Number(p.amount || 0), 0);

  const totalOutstanding = workers.reduce((s, w) => s + Number(w.outstandingBalance || 0), 0);
  const totalTxCount = payments.length + advances.length + deductions.length;

  const formatINR = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;

  return (
    <Layout title="Payments" user={user} onLogout={onLogout}>
      {/* Payment Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 shadow-sm flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-lg text-light-on-surface-variant">Total Paid</span>
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-success-container text-on-success-container">
              <span className="material-symbols-outlined text-title-lg">check_circle</span>
            </span>
          </header>
          <p className="font-headline text-display-lg-mobile text-success tabular-nums">{formatINR(totalPaid)}</p>
        </article>

        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 shadow-sm flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-lg text-light-on-surface-variant">Outstanding Due</span>
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-warning-container text-on-warning-container">
              <span className="material-symbols-outlined text-title-lg">schedule</span>
            </span>
          </header>
          <p className="font-headline text-display-lg-mobile text-warning tabular-nums">
            {formatINR(totalOutstanding)}
          </p>
        </article>

        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 shadow-sm flex flex-col justify-between gap-2">
          <header className="flex items-center justify-between">
            <span className="font-label text-label-lg text-light-on-surface-variant">Total Transactions</span>
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-surface-container text-light-primary-container">
              <span className="material-symbols-outlined text-title-lg">receipt_long</span>
            </span>
          </header>
          <p className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">{totalTxCount}</p>
        </article>
      </section>

      {/* Record Payment / Advance / Deduction + History */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Left Form */}
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-5">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {txMode === 'payment'
                ? 'Record Payment'
                : txMode === 'advance'
                ? 'Record Advance'
                : 'Record Deduction'}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Log wage payments, advances, or deductions
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant">
            {['payment', 'advance', 'deduction'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setTxMode(m);
                  setSavedMsg('');
                }}
                className={`py-2 rounded-sm font-label text-label-sm capitalize transition-colors ${
                  txMode === m
                    ? 'bg-light-primary-container text-light-on-primary-container shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface">Select worker</span>
              <select
                value={workerId}
                onChange={(e) => setWorkerId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:outline-none focus:border-light-primary-container"
              >
                {workers.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.name} — {formatINR(w.outstandingBalance)} due
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface">Amount (₹)</span>
              <input
                type="number"
                required
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 2000"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md tabular-nums focus:outline-none focus:border-light-primary-container"
              />
            </label>

            <div className={txMode === 'payment' ? 'grid grid-cols-2 gap-3' : 'flex flex-col'}>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-light-on-surface">Date</span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md tabular-nums focus:outline-none focus:border-light-primary-container"
                />
              </label>

              {txMode === 'payment' && (
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-light-on-surface">Method</span>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:outline-none focus:border-light-primary-container"
                  >
                    <option value="UPI">UPI (GPay / PhonePe)</option>
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </label>
              )}
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface">
                {txMode === 'deduction' ? 'Reason' : 'Notes'}{' '}
                {txMode !== 'deduction' && <span className="text-light-outline font-body">(optional)</span>}
              </span>
              <input
                type="text"
                required={txMode === 'deduction'}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={txMode === 'deduction' ? 'e.g. Damaged tools / Leave penalty' : 'e.g. Weekly settlement'}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:outline-none focus:border-light-primary-container"
              />
            </label>

            <button
              type="submit"
              className="w-full min-h-[48px] px-5 py-3 rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-lg shadow-sm hover:bg-light-primary transition-colors flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-title-md">payments</span>
              <span>
                {txMode === 'payment'
                  ? 'Record Payment'
                  : txMode === 'advance'
                  ? 'Record Advance'
                  : 'Record Deduction'}
              </span>
            </button>

            {savedMsg && (
              <p className="font-label text-label-md text-success bg-success-container/60 px-3.5 py-2 rounded-md">
                {savedMsg}
              </p>
            )}
          </form>
        </div>

        {/* Right: Payment & Transaction History */}
        <div className="xl:col-span-2 flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-light-on-surface">Payment History</h2>
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant">Date</th>
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant">Worker</th>
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant">Type / Method</th>
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant">Status</th>
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-surface-container-high">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-light-on-surface-variant">
                      Loading payments...
                    </td>
                  </tr>
                ) : payments.length === 0 && advances.length === 0 && deductions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-light-on-surface-variant">
                      No transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  <>
                    {payments.map((p) => (
                      <tr key={p._id} className="hover:bg-light-surface-container-low transition-colors">
                        <td className="px-5 py-4 font-body text-body-md text-light-on-surface-variant tabular-nums">
                          {p.date}
                        </td>
                        <td className="px-5 py-4 font-title text-title-md text-light-on-surface">{p.workerName}</td>
                        <td className="px-5 py-4 font-body text-body-md text-light-on-surface-variant">
                          {p.method} {p.notes ? `· ${p.notes}` : ''}
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                            <span className="material-symbols-outlined text-label-sm">check_circle</span>
                            <span>{p.status}</span>
                          </span>
                        </td>
                        <td className="px-5 py-4 font-title text-title-md text-success text-right tabular-nums">
                          {formatINR(p.amount)}
                        </td>
                      </tr>
                    ))}
                    {advances.map((a) => (
                      <tr key={a._id} className="hover:bg-light-surface-container-low transition-colors">
                        <td className="px-5 py-4 font-body text-body-md text-light-on-surface-variant tabular-nums">
                          {a.date}
                        </td>
                        <td className="px-5 py-4 font-title text-title-md text-light-on-surface">{a.workerName}</td>
                        <td className="px-5 py-4 font-body text-body-md text-light-on-surface-variant">
                          Advance {a.notes ? `· ${a.notes}` : ''}
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                            <span>Advance</span>
                          </span>
                        </td>
                        <td className="px-5 py-4 font-title text-title-md text-warning text-right tabular-nums">
                          {formatINR(a.amount)}
                        </td>
                      </tr>
                    ))}
                    {deductions.map((d) => (
                      <tr key={d._id} className="hover:bg-light-surface-container-low transition-colors">
                        <td className="px-5 py-4 font-body text-body-md text-light-on-surface-variant tabular-nums">
                          {d.date}
                        </td>
                        <td className="px-5 py-4 font-title text-title-md text-light-on-surface">{d.workerName}</td>
                        <td className="px-5 py-4 font-body text-body-md text-light-on-surface-variant">
                          Deduction · {d.reason}
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm">
                            <span>Deduction</span>
                          </span>
                        </td>
                        <td className="px-5 py-4 font-title text-title-md text-light-error text-right tabular-nums">
                          -{formatINR(d.amount)}
                        </td>
                      </tr>
                    ))}
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </Layout>
  );
}
