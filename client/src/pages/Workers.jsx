import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api';
import Layout from '../components/Layout';

export default function Workers({ user, onLogout }) {
  const [searchParams] = useSearchParams();
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [workTypeFilter, setWorkTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Add / Edit form state
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [workType, setWorkType] = useState('Construction');
  const [dailyWage, setDailyWage] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetchWorkers();
  }, []);

  const fetchWorkers = async () => {
    try {
      const res = await api.get('/workers');
      setWorkers(res.data.workers || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSavedMsg('');
    try {
      if (editingId) {
        await api.put(`/workers/${editingId}`, {
          name,
          phone,
          workType,
          dailyWage: Number(dailyWage),
        });
        setSavedMsg(`Updated ${name} successfully.`);
        setEditingId(null);
      } else {
        await api.post('/workers', {
          name,
          phone,
          workType,
          dailyWage: Number(dailyWage),
        });
        setSavedMsg(`Added ${name} (₹${dailyWage}/day) successfully.`);
      }
      setName('');
      setPhone('');
      setWorkType('Construction');
      setDailyWage('');
      fetchWorkers();
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Could not save worker.');
    }
  };

  const startEdit = (w) => {
    setEditingId(w._id);
    setName(w.name);
    setPhone(w.phone || '');
    setWorkType(w.workType || 'Construction');
    setDailyWage(String(w.dailyWage));
    setSavedMsg('');
    setErrorMsg('');
  };

  const handleDelete = async (w) => {
    if (!window.confirm(`Delete ${w.name} and all their attendance/payment records?`)) return;
    try {
      await api.delete(`/workers/${w._id}`);
      fetchWorkers();
    } catch (err) {
      alert('Failed to delete worker.');
    }
  };

  const filteredWorkers = workers.filter((w) => {
    const matchesSearch =
      w.name.toLowerCase().includes(search.toLowerCase()) ||
      (w.workType || '').toLowerCase().includes(search.toLowerCase());
    const matchesType = workTypeFilter === 'All' || w.workType === workTypeFilter;
    const matchesStatus = statusFilter === 'All' || w.todayStatus === statusFilter;
    return matchesSearch && matchesType && matchesStatus;
  });

  const getInitials = (n) =>
    (n || 'W')
      .split(' ')
      .map((p) => p[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

  const renderStatusBadge = (status) => {
    if (status === 'Present') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
          <span className="material-symbols-outlined text-label-sm">check_circle</span>
          <span>Present</span>
        </span>
      );
    }
    if (status === 'Half-day') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
          <span className="material-symbols-outlined text-label-sm">timelapse</span>
          <span>Half-day</span>
        </span>
      );
    }
    if (status === 'Absent') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm">
          <span className="material-symbols-outlined text-label-sm">cancel</span>
          <span>Absent</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-sm">
        <span>Not Marked</span>
      </span>
    );
  };

  return (
    <Layout title="Workers" user={user} onLogout={onLogout}>
      {/* Search & Filters */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined text-title-md text-light-outline absolute left-3.5 top-3 pointer-events-none">
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by worker name or role..."
              className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:outline-none focus:border-light-primary-container"
            />
          </div>
          <select
            value={workTypeFilter}
            onChange={(e) => setWorkTypeFilter(e.target.value)}
            aria-label="Filter by work type"
            className="min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:outline-none focus:border-light-primary-container"
          >
            <option value="All">All work types</option>
            <option value="Construction">Construction</option>
            <option value="Housekeeping">Housekeeping</option>
            <option value="Domestic work">Domestic work</option>
            <option value="Electrical / Plumbing">Electrical / Plumbing</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:outline-none focus:border-light-primary-container"
          >
            <option value="All">All statuses</option>
            <option value="Present">Present</option>
            <option value="Half-day">Half-day</option>
            <option value="Absent">Absent</option>
          </select>
        </div>
      </section>

      {/* Layout Grid: Worker List + Add Worker Form */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Left 2 Cols: Desktop Table & Mobile Cards */}
        <div className="xl:col-span-2 flex flex-col gap-4">
          {/* Desktop Table */}
          <div className="hidden md:block bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant">Worker</th>
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant">Work type</th>
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant text-right">Daily wage</th>
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant">Today</th>
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant text-right">Outstanding</th>
                  <th className="px-5 py-3.5 font-label text-label-sm text-light-on-surface-variant text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-surface-container-high">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-light-on-surface-variant">
                      Loading workers...
                    </td>
                  </tr>
                ) : filteredWorkers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-light-on-surface-variant">
                      No workers found. Add one using the form on the right.
                    </td>
                  </tr>
                ) : (
                  filteredWorkers.map((w) => (
                    <tr key={w._id} className="hover:bg-light-surface-container-low transition-colors duration-state-change">
                      <td className="px-5 py-4">
                        <Link to={`/workers/${w._id}`} className="flex items-center gap-3 group">
                          <span className="w-9 h-9 rounded-full bg-light-surface-container text-light-primary-container flex items-center justify-center font-label text-label-sm shrink-0">
                            {getInitials(w.name)}
                          </span>
                          <div>
                            <span className="font-title text-title-md text-light-on-surface group-hover:underline block">
                              {w.name}
                            </span>
                            {w.isDemo && (
                              <span className="text-[11px] font-label text-light-outline">Demo</span>
                            )}
                          </div>
                        </Link>
                      </td>
                      <td className="px-5 py-4 font-body text-body-md text-light-on-surface-variant">{w.workType}</td>
                      <td className="px-5 py-4 font-body text-body-md text-light-on-surface text-right tabular-nums">
                        ₹{w.dailyWage}/day
                      </td>
                      <td className="px-5 py-4">{renderStatusBadge(w.todayStatus)}</td>
                      <td
                        className={`px-5 py-4 font-title text-title-md text-right tabular-nums ${
                          w.outstandingBalance > 0 ? 'text-warning' : 'text-success'
                        }`}
                      >
                        ₹{Number(w.outstandingBalance || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/workers/${w._id}`}
                            className="font-label text-label-lg text-light-primary-container hover:underline"
                          >
                            View
                          </Link>
                          <button
                            type="button"
                            onClick={() => startEdit(w)}
                            className="p-1 text-light-on-surface-variant hover:text-light-primary-container"
                            title="Edit worker"
                          >
                            <span className="material-symbols-outlined text-title-md">edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(w)}
                            className="p-1 text-light-on-surface-variant hover:text-light-error"
                            title="Delete worker"
                          >
                            <span className="material-symbols-outlined text-title-md">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Worker Cards */}
          <div className="md:hidden flex flex-col gap-3">
            {filteredWorkers.map((w) => (
              <article
                key={w._id}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-4 shadow-sm flex flex-col gap-3"
              >
                <header className="flex items-start justify-between gap-2">
                  <div>
                    <Link to={`/workers/${w._id}`} className="font-title text-title-lg text-light-on-surface hover:underline">
                      {w.name}
                    </Link>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {w.workType} · ₹{w.dailyWage}/day
                    </p>
                  </div>
                  {renderStatusBadge(w.todayStatus)}
                </header>
                <div className="flex items-center justify-between pt-2 border-t border-light-surface-container-high">
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    Outstanding:{' '}
                    <strong className={w.outstandingBalance > 0 ? 'text-warning tabular-nums' : 'text-success tabular-nums'}>
                      ₹{Number(w.outstandingBalance || 0).toLocaleString('en-IN')}
                    </strong>
                  </span>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => startEdit(w)} className="font-label text-label-md text-light-on-surface-variant">
                      Edit
                    </button>
                    <Link to={`/workers/${w._id}`} className="font-label text-label-lg text-light-primary-container">
                      View details
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Right Col: Add / Edit Worker Form */}
        <aside className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                {editingId ? 'Edit Worker' : 'Add New Worker'}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {editingId ? 'Update worker details' : 'Register a worker in seconds'}
              </p>
            </div>
            <span className="w-10 h-10 rounded-full bg-light-surface-container text-light-primary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-title-lg">
                {editingId ? 'edit' : 'person_add'}
              </span>
            </span>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface">Worker name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ravi Kumar"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:outline-none focus:border-light-primary-container"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface">
                Phone number <span className="text-light-outline font-body">(optional)</span>
              </span>
              <input
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:outline-none focus:border-light-primary-container"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface">Work type</span>
              <select
                value={workType}
                onChange={(e) => setWorkType(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:outline-none focus:border-light-primary-container"
              >
                <option value="Construction">Construction</option>
                <option value="Housekeeping">Housekeeping</option>
                <option value="Domestic work">Domestic work</option>
                <option value="Electrical / Plumbing">Electrical / Plumbing</option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface">Daily wage (₹)</span>
              <input
                type="number"
                required
                min="1"
                value={dailyWage}
                onChange={(e) => setDailyWage(e.target.value)}
                placeholder="e.g. 700"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md tabular-nums focus:outline-none focus:border-light-primary-container"
              />
            </label>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 min-h-[46px] px-5 py-2.5 rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-lg shadow-sm hover:bg-light-primary transition-colors"
              >
                {editingId ? 'Save Changes' : 'Add Worker'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setName('');
                    setPhone('');
                    setDailyWage('');
                  }}
                  className="min-h-[46px] px-4 py-2.5 rounded-md border border-light-outline-variant text-light-on-surface font-label text-label-lg"
                >
                  Cancel
                </button>
              )}
            </div>

            {savedMsg && (
              <p className="font-label text-label-md text-success bg-success-container/60 px-3.5 py-2 rounded-md">
                {savedMsg}
              </p>
            )}
            {errorMsg && (
              <p className="font-label text-label-md text-light-on-error-container bg-light-error-container px-3.5 py-2 rounded-md">
                {errorMsg}
              </p>
            )}
          </form>
        </aside>
      </section>
    </Layout>
  );
}
