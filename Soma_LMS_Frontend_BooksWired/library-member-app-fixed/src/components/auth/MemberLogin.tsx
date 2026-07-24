/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';
import { login } from '../../api/auth';
import { ApiError } from '../../api/client';

interface MemberLoginProps {
  onNavigate: (path: string) => void;
  onSuccess: (emailOrPhone: string, role: 'Member') => void;
  showToast: (message: string, type: 'success' | 'error' | 'info') => void;
  defaultEmail?: string;
}

export default function MemberLogin({ onNavigate, onSuccess, showToast, defaultEmail = '' }: MemberLoginProps) {
  const [username, setUsername] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!username.trim()) {
      newErrors.username = 'Email or Phone Number is required';
    }
    if (!password) {
      newErrors.password = 'Password is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      showToast('Please fill in all required fields.', 'error');
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const result = await login(username.trim(), password);
      showToast('Login successful!', 'success');
      // Pass the full auth result up so App.tsx can store role/userId
      // and hydrate member data from the backend.
      onSuccess(result.username, 'Member');
      onNavigate('/member/dashboard');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Login failed. Try again.';
      showToast(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = () => {
    if (!username.trim()) {
      showToast('Please enter your email or phone number first to request a reset link.', 'info');
      return;
    }
    showToast(`Password reset OTP code sent successfully to: ${username}`, 'success');
  };

  return (
    <div className="flex-1 flex flex-col justify-between px-5 py-8 bg-[#FAF7F2] h-full" id="member-login-container">
      <div className="space-y-6 pt-6 text-left">
        {/* App Logo & Heading */}
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#C85A32] flex items-center justify-center text-white font-serif font-black text-xl shadow-md mx-auto mb-3">
            S
          </div>
          <h1 className="text-xl font-serif font-black text-stone-900 tracking-tight">
            Soma LMS
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Welcome back
          </p>
        </div>

        {/* Form fields */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div>
            <label className="block text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5">
              Email or Phone Number
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (errors.username) setErrors(prev => ({ ...prev, username: '' }));
              }}
              placeholder="e.g. +254712345678"
              className={`w-full px-3.5 py-2.5 bg-white border ${
                errors.username ? 'border-red-500 focus:border-red-500' : 'border-[#EAE3D5] focus:border-[#C85A32]'
              } text-stone-800 rounded-xl font-medium text-xs focus:outline-none`}
            />
            {errors.username && (
              <p className="text-[10px] text-red-500 mt-1 font-semibold flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {errors.username}
              </p>
            )}
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-[10px] font-black text-stone-400 uppercase tracking-wider">
                Password
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-[10px] font-bold text-[#C85A32] hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors(prev => ({ ...prev, password: '' }));
                }}
                placeholder="••••••••"
                className={`w-full pl-3.5 pr-10 py-2.5 bg-white border ${
                  errors.password ? 'border-red-500 focus:border-red-500' : 'border-[#EAE3D5] focus:border-[#C85A32]'
                } text-stone-800 rounded-xl font-medium text-xs focus:outline-none`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 transform -translate-y-1/2 text-stone-400 hover:text-stone-600 focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-[10px] text-red-500 mt-1 font-semibold flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {errors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#C85A32] hover:bg-[#B34E29] text-white font-black py-3 px-4 rounded-xl text-xs shadow-lg active:scale-98 transition-all pt-3.5 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {isSubmitting ? 'Logging in...' : 'Log In'}
          </button>
        </form>
      </div>

      {/* No Account footer link */}
      <div className="text-center mt-6 pb-2">
        <button
          onClick={() => onNavigate('/member/signup')}
          className="text-stone-500 hover:text-[#C85A32] text-xs font-bold transition-all"
        >
          Don't have an account? <span className="underline decoration-1 decoration-amber-600">Sign up</span>
        </button>
      </div>
    </div>
  );
}
