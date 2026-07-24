/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Eye, EyeOff, ShieldAlert, AlertCircle, Lock, Mail, User, CheckCircle2, ChevronRight, Loader2 } from 'lucide-react';
import { login, toAppRole } from '../../api/auth';
import { ApiError } from '../../api/client';

interface StaffLoginProps {
  onNavigate: (path: string) => void;
  onSuccess: (username: string, role: 'Super Admin' | 'Finance Officer' | 'Library Manager' | 'Librarian') => void;
  showToast: (message: string, type: 'success' | 'error' | 'info') => void;
  staffAccounts: any[];
  staffApplications: any[];
  onAddStaffApplication: (app: { email: string; role: 'Super Admin' | 'Finance Officer' | 'Library Manager' | 'Librarian' }) => void;
}

export default function StaffLogin({ 
  onNavigate, 
  onSuccess, 
  showToast,
  staffAccounts = [],
  staffApplications = [],
  onAddStaffApplication
}: StaffLoginProps) {
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  
  // Sign In States
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sign Up States
  const [signupEmail, setSignupEmail] = useState('');
  const [signupRole, setSignupRole] = useState<'Super Admin' | 'Finance Officer' | 'Library Manager' | 'Librarian'>('Librarian');
  const [isSignupSubmitted, setIsSignupSubmitted] = useState(false);

  const isLocked = failedAttempts >= 5;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (isLocked) {
      setErrorMsg('Too many failed attempts. Please contact your administrator.');
      showToast('Form is locked due to too many failed attempts.', 'error');
      return;
    }

    if (!username.trim() || !password) {
      setErrorMsg('Invalid username or password');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await login(username.trim(), password);

      // A MEMBER account has no place in the staff portal, even if the
      // credentials are otherwise valid — this is not a failed-attempt
      // case, just the wrong door.
      if (result.role === 'MEMBER') {
        setErrorMsg('This account is a member account. Use the member login.');
        showToast('This account is a member account. Use the member login.', 'error');
        setIsSubmitting(false);
        return;
      }

      const matchedRole = toAppRole(result.role) as
        | 'Super Admin' | 'Finance Officer' | 'Library Manager' | 'Librarian';

      setFailedAttempts(0);
      showToast('Welcome back to the Staff Portal!', 'success');
      onSuccess(result.username, matchedRole);

      if (matchedRole === 'Super Admin') {
        onNavigate('/admin/dashboard');
      } else if (matchedRole === 'Finance Officer') {
        onNavigate('/finance/dashboard');
      } else if (matchedRole === 'Library Manager') {
        onNavigate('/manager/dashboard');
      } else if (matchedRole === 'Librarian') {
        onNavigate('/librarian/dashboard');
      }
    } catch (err) {
      const newFailed = failedAttempts + 1;
      setFailedAttempts(newFailed);

      const backendMessage = err instanceof ApiError ? err.message : null;

      if (newFailed >= 5) {
        setErrorMsg('Too many failed attempts. Please contact your administrator.');
        showToast('Portal Access Locked.', 'error');
      } else {
        setErrorMsg(backendMessage || 'Invalid username or password');
        showToast(`Login failed. ${5 - newFailed} attempts remaining.`, 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupEmail.trim() || !signupEmail.includes('@')) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }

    onAddStaffApplication({
      email: signupEmail.trim(),
      role: signupRole
    });

    setIsSignupSubmitted(true);
    showToast('Staff Access Application Submitted to Super Admin!', 'success');
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-800 flex flex-col items-center justify-center p-4 md:p-8 relative select-none font-sans" id="staff-login-page">
      {/* Background Ambience Decorations */}
      <div className="absolute top-10 left-10 w-64 h-64 rounded-full bg-[#EAE3D5] blur-3xl opacity-30 pointer-events-none z-0" />
      <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-[#C85A32]/5 blur-3xl opacity-40 pointer-events-none z-0" />

      {/* Login Card */}
      <div className="w-full max-w-md bg-white border border-[#EAE3D5] rounded-3xl p-6 md:p-8 shadow-xl z-10 text-left relative overflow-hidden">
        
        {/* Absolute top border strip for staff identity */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-stone-800" />

        {/* Logo and Headings */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-stone-800 flex items-center justify-center text-amber-400 font-serif font-black text-xl shadow-md mx-auto mb-3">
            S
          </div>
          <h1 className="text-xl font-serif font-black text-stone-900 tracking-tight leading-none">
            Soma LMS
          </h1>
          <p className="text-xs text-stone-500 font-medium mt-2">
            Staff Portal
          </p>
        </div>

        {/* Tab switchers */}
        <div className="flex border-b border-[#EAE3D5] mb-6">
          <button
            type="button"
            onClick={() => { setActiveTab('signin'); setIsSignupSubmitted(false); }}
            className={`flex-1 pb-3 text-center text-xs font-bold transition-all border-b-2 ${
              activeTab === 'signin'
                ? 'border-stone-800 text-stone-900 font-black'
                : 'border-transparent text-stone-400 hover:text-stone-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('signup')}
            className={`flex-1 pb-3 text-center text-xs font-bold transition-all border-b-2 ${
              activeTab === 'signup'
                ? 'border-stone-800 text-stone-900 font-black'
                : 'border-transparent text-stone-400 hover:text-stone-600'
            }`}
          >
            Request Access (Sign Up)
          </button>
        </div>

        {activeTab === 'signin' ? (
          <>
            {/* Locking warning overlay banner if locked */}
            {isLocked && (
              <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-start gap-2.5">
                <Lock className="w-4 h-4 shrink-0 text-rose-600 mt-0.5 animate-bounce" />
                <div>
                  <span className="font-extrabold uppercase block tracking-wider text-[10px] text-rose-600 mb-0.5">Access Locked</span>
                  <p className="font-medium leading-relaxed">Too many failed attempts. Please contact your administrator.</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Username Input */}
              <div>
                <label className="block text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isLocked}
                  placeholder="Enter your staff username"
                  className="w-full px-4 py-3 bg-white border border-[#EAE3D5] text-stone-800 rounded-xl font-medium text-xs focus:outline-none focus:border-stone-800 disabled:bg-stone-50 disabled:text-stone-400"
                />
              </div>

              {/* Password Input */}
              <div>
                <label className="block text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLocked}
                    placeholder="••••••••"
                    className="w-full pl-4 pr-11 py-3 bg-white border border-[#EAE3D5] text-stone-800 rounded-xl font-medium text-xs focus:outline-none focus:border-stone-800 disabled:bg-stone-50 disabled:text-stone-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLocked}
                    className="absolute right-3.5 top-1/2 transform -translate-y-1/2 text-stone-400 hover:text-stone-600 focus:outline-none"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Error message block */}
              {errorMsg && !isLocked && (
                <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-700 text-[11px] font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Submit Action */}
              <button
                type="submit"
                disabled={isLocked || isSubmitting}
                className="w-full bg-stone-800 hover:bg-stone-900 text-amber-400 font-serif font-black py-3 px-4 rounded-xl text-xs shadow-lg active:scale-98 transition-all disabled:bg-stone-200 disabled:text-stone-400 disabled:shadow-none cursor-pointer flex items-center justify-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isSubmitting ? 'Logging in...' : 'Log In to Portal'}
              </button>
            </form>
          </>
        ) : (
          /* Sign Up Flow */
          isSignupSubmitted ? (
            <div className="text-center py-6 space-y-4 animate-fadeIn">
              <div className="w-16 h-16 bg-emerald-50 border border-emerald-100 rounded-full flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-serif font-black text-stone-900 text-base">Application Submitted!</h3>
                <p className="text-xs text-stone-500 mt-2 leading-relaxed">
                  Your request to join as a <span className="font-bold text-stone-800">{signupRole}</span> has been successfully sent to the <span className="font-bold text-stone-800">Super Admin</span>.
                </p>
                <p className="text-[11px] text-stone-400 mt-4 leading-relaxed bg-[#FAF7F2] p-3 rounded-xl border border-[#EAE3D5]">
                  Once approved, a system account with your username and password will be generated and simulated as sent to <span className="font-mono text-stone-600 font-semibold">{signupEmail}</span> automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsSignupSubmitted(false);
                  setActiveTab('signin');
                }}
                className="w-full bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold py-2.5 px-4 rounded-xl text-xs border border-stone-200 transition-all cursor-pointer"
              >
                Return to Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleSignupSubmit} className="space-y-5 animate-fadeIn">
              {/* Email Address */}
              <div>
                <label className="block text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-3 bg-white border border-[#EAE3D5] text-stone-800 rounded-xl font-medium text-xs focus:outline-none focus:border-stone-800"
                  />
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              {/* Role Selection */}
              <div>
                <label className="block text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5">
                  Requested Staff Role
                </label>
                <select
                  value={signupRole}
                  onChange={(e) => setSignupRole(e.target.value as any)}
                  className="w-full px-4 py-3 bg-white border border-[#EAE3D5] text-stone-800 rounded-xl font-medium text-xs focus:outline-none focus:border-stone-800 cursor-pointer"
                >
                  <option value="Librarian">Desk Librarian</option>
                  <option value="Library Manager">Library Manager</option>
                  <option value="Finance Officer">Finance Officer</option>
                  <option value="Super Admin">Super Admin (System Owner)</option>
                </select>
                <p className="text-[10px] text-stone-400 mt-1.5 italic">
                  Roles determine console privileges and actions.
                </p>
              </div>

              {/* Submit Sign Up */}
              <button
                type="submit"
                className="w-full bg-stone-800 hover:bg-stone-900 text-amber-400 font-serif font-black py-3 px-4 rounded-xl text-xs shadow-lg active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-1"
              >
                <span>Submit Staff Application</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            </form>
          )
        )}

        {/* Back to Member View trigger */}
        <div className="mt-6 pt-4 border-t border-[#EAE3D5] text-center">
          <button
            type="button"
            onClick={() => onNavigate('/member/login')}
            className="text-xs text-stone-500 hover:text-[#C85A32] font-semibold flex items-center justify-center gap-1 mx-auto cursor-pointer"
          >
            <span>← Switch to Member Portal</span>
          </button>
        </div>
      </div>

      {/* Subtle brand attribution footer */}
      <p className="mt-8 text-[10px] text-stone-400 font-mono tracking-wide">
        SOMA LIBRARY MANAGEMENT SYSTEM • SECURE PORTAL
      </p>
    </div>
  );
}
