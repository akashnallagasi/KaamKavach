import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api';
import Layout from '../components/Layout';

export default function Attendance({ user, onLogout }) {
  const [searchParams] = useSearchParams();
  const [workers, setWorkers] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [workerId, setWorkerId] = useState(searchParams.get('workerId') || '');
  const [status, setStatus] = useState('Present');
  const [hoursWorked, setHoursWorked] = useState(8);
  const [overtimeHours, setOvertimeHours] = useState(0);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [wRes, aRes] = await Promise.all([api.get('/workers'), api.get('/attendance')]);
      const wList = wRes.data.workers || [];
      setWorkers(wList);
      if (!workerId && wList.length > 0) {
        setWorkerId(wList[0]._id);
      }
      setRecords(aRes.data.attendance || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (newStatus) => {
    setStatus(newStatus);
    if (newStatus === 'Present') setHoursWorked(8);
    else if (newStatus === 'Half-day') setHoursWorked(4);
    else {
      setHoursWorked(0);
      setOvertimeHours(0);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSavedMsg('');
    if (!workerId) return;
    try {
      const res = await api.post('/attendance', {
        workerId,
        date,
        status,
        hoursWorked: Number(hoursWorked),
        overtimeHours: Number(overtimeHours),
      });
      setSavedMsg(
        `Attendance saved for ${res.data.attendance.workerName}: ₹${res.data.attendance.wageEarned} earned.`
      );
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || 'Could not save attendance.');
    }
  };

  return (
    <Layout title="Attendance" user={user} onLogout={onLogout}>
      {/* Quick Attendance Recorder Card */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">Record Daily Attendance</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Large tap targets for fast site check-ins
            </p>
          </div>
          <Link
            to="/voice"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success-container text-on-success-container font-label text-label-lg w-fit hover:bg-success-container/80 transition-colors"
          >
            <span className="material-symbols-outlined text-title-md">mic</span>
            <span>Mark by Voice</span>
          </Link>
        </div>

        <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface">Date</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md tabular-nums focus:outline-none focus:border-light-primary-container"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface">Worker</span>
            <select
              value={workerId}
              onChange={(e) => setWorkerId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:outline-none focus:border-light-primary-container"
            >
              {workers.map((w) => (
                <option key={w._id} value={w._id}>
                  {w.name} ({w.workType} · ₹{w.dailyWage}/day)
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface">Working hours</span>
            <input
              type="number"
              min="0"
              max="16"
              value={hoursWorked}
              onChange={(e) => setHoursWorked(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md tabular-nums focus:outline-none focus:border-light-primary-container"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface">Overtime hours</span>
            <input
              type="number"
              min="0"
              max="8"
              value={overtimeHours}
              onChange={(e) => setOvertimeHours(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md tabular-nums focus:outline-none focus:border-light-primary-container"
            />
          </label>

          {/* Status Selector */}
          <div className="md:col-span-2 lg:col-span-3 flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface">Attendance status</span>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => handleStatusChange('Present')}
                className={`min-h-[48px] px-4 py-2.5 rounded-md font-label text-label-lg flex items-center justify-center gap-2 transition-colors ${
                  status === 'Present'
                    ? 'bg-success-container text-on-success-container border-2 border-success'
                    : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-success-container/30'
                }`}
              >
                <span className="material-symbols-outlined text-title-md">check_circle</span>
                <span>Present</span>
              </button>

              <button
                type="button"
                onClick={() => handleStatusChange('Half-day')}
                className={`min-h-[48px] px-4 py-2.5 rounded-md font-label text-label-lg flex items-center justify-center gap-2 transition-colors ${
                  status === 'Half-day'
                    ? 'bg-warning-container text-on-warning-container border-2 border-warning'
                    : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-warning-container/40'
                }`}
              >
                <span className="material-symbols-outlined text-title-md text-warning">timelapse</span>
                <span>Half-day</span>
              </button>

              <button
                type="button"
                onClick={() => handleStatusChange('Absent')}
                className={`min-h-[48px] px-4 py-2.5 rounded-md font-label text-label-lg flex items-center justify-center gap-2 transition-colors ${
                  status === 'Absent'
                    ? 'bg-light-error-container text-light-on-error-container border-2 border-light-error'
                    : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-error-container/40'
                }`}
              >
                <span className="material-symbols-outlined text-title-md text-light-error">cancel</span>
                <span>Absent</span>
              </button>
            </div>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full min-h-[48px] px-5 py-3 rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-lg shadow-sm hover:bg-light-primary transition-colors duration-state-change flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-title-md">save</span>
              <span>Save Attendance</span>
            </button>
          </div>
        </form>

        {savedMsg && (
          <p className="font-label text-label-lg text-success bg-success-container/50 px-4 py-2.5 rounded-md">
            {savedMsg}
          </p>
        )}
      </section>

      {/* Attendance History Table */}
      <section className="flex flex-col gap-3">
        <h2 className="font-headline text-headline-md text-light-on-surface">Attendance History</h2>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
                <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant">Date</th>
                <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant">Worker</th>
                <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant">Status</th>
                <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant text-right">Hours</th>
                <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant text-right">Overtime</th>
                <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant text-right">Wage earned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-surface-container-high">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-light-on-surface-variant">
                    Loading attendance records...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-light-on-surface-variant">
                    No attendance records yet.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r._id} className="hover:bg-light-surface-container-low transition-colors">
                    <td className="px-5 py-4 font-body text-body-md text-light-on-surface-variant tabular-nums">
                      {r.date}
                    </td>
                    <td className="px-5 py-4 font-title text-title-md text-light-on-surface">{r.workerName}</td>
                    <td className="px-5 py-4">
                      {r.status === 'Present' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                          <span className="material-symbols-outlined text-label-sm">check_circle</span>
                          <span>Present</span>
                        </span>
                      ) : r.status === 'Half-day' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                          <span className="material-symbols-outlined text-label-sm">timelapse</span>
                          <span>Half-day</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm">
                          <span className="material-symbols-outlined text-label-sm">cancel</span>
                          <span>Absent</span>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 font-body text-body-md text-light-on-surface text-right tabular-nums">
                      {r.hoursWorked} hrs
                    </td>
                    <td
                      className={`px-5 py-4 font-body text-body-md text-right tabular-nums ${
                        r.overtimeHours > 0 ? 'text-warning font-semibold' : 'text-light-on-surface-variant'
                      }`}
                    >
                      {r.overtimeHours > 0 ? `+${r.overtimeHours} hrs` : '0 hrs'}
                    </td>
                    <td className="px-5 py-4 font-title text-title-md text-success text-right tabular-nums">
                      ₹{Number(r.wageEarned || 0).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </Layout>
  );
}
