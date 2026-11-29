import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';

export default function Auth({ mode = 'login', onAuthSuccess }) {
  const navigate = useNavigate();
  const isRegister = mode === 'register';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Site Contractor');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const payload = isRegister
        ? { name, email, password, role, seedDemo: true }
        : { email, password };
      const res = await api.post(endpoint, payload);
      onAuthSuccess(res.data.token, res.data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/demo-login');
      onAuthSuccess(res.data.token, res.data.user);
      navigate('/dashboard');
    } catch (err) {
      setError('Could not log in to demo account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-light-surface flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 sm:p-8 shadow-sm flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <Link to="/" className="w-10 h-10 rounded-md bg-light-primary-container flex items-center justify-center text-light-on-primary-container">
            <span className="material-symbols-outlined text-headline-md" style={{ fontVariationSettings: "'FILL' 1" }}>
              shield_person
            </span>
          </Link>
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              {isRegister ? 'Create your KaamKavach account' : 'Welcome back to KaamKavach'}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {isRegister ? 'Start managing work and wages by voice' : 'Sign in to your wage diary'}
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-md bg-light-error-container text-light-on-error-container font-label text-label-md">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {isRegister && (
            <>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-light-on-surface">Full name</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rajesh Kumar"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:outline-none focus:border-light-primary-container"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-light-on-surface">Role</span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:outline-none focus:border-light-primary-container"
                >
                  <option>Site Contractor</option>
                  <option>Small Business Owner</option>
                  <option>Worker / Supervisor</option>
                </select>
              </label>
            </>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface">Email address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rajesh@kaamkavach.in"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:outline-none focus:border-light-primary-container"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface">Password</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:outline-none focus:border-light-primary-container"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-lg shadow-sm hover:bg-light-primary transition-colors disabled:opacity-60"
          >
            {loading ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div className="relative flex items-center justify-center">
          <div className="border-t border-light-surface-container-high w-full"></div>
          <span className="bg-light-surface-container-lowest px-3 font-label text-label-sm text-light-outline">
            OR
          </span>
          <div className="border-t border-light-surface-container-high w-full"></div>
        </div>

        <button
          type="button"
          onClick={handleDemoLogin}
          disabled={loading}
          className="w-full min-h-[46px] px-5 py-2.5 rounded-md bg-success-container text-on-success-container border border-success/30 font-label text-label-lg hover:bg-success-container/80 transition-colors flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-title-md">bolt</span>
          <span>Instant Demo Login (Rajesh Kumar)</span>
        </button>

        <p className="text-center font-body text-body-md text-light-on-surface-variant">
          {isRegister ? 'Already have an account? ' : "Don't have an account? "}
          <Link
            to={isRegister ? '/login' : '/register'}
            className="font-label text-light-primary-container hover:underline"
          >
            {isRegister ? 'Sign in' : 'Register'}
          </Link>
        </p>
      </div>
    </div>
  );
}
