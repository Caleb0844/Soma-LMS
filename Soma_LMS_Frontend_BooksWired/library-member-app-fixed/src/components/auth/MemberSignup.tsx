/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Eye, EyeOff, Check, AlertCircle } from 'lucide-react';

import { registerMember } from '../../api/auth';
import { ApiError } from '../../api/client';

interface MemberSignupProps {
  onNavigate: (path: string) => void;
  showToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export default function MemberSignup({ onNavigate, showToast }: MemberSignupProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Password visibility states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Errors state
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSuccess, setIsSuccess] = useState(false);

  // Password strength calculation
  const getPasswordStrength = (pwd: string): { label: 'Weak' | 'Fair' | 'Strong'; color: string; bg: string } => {
    if (!pwd) return { label: 'Weak', color: 'text-stone-400', bg: 'bg-stone-200' };
    if (pwd.length < 8) return { label: 'Weak', color: 'text-rose-600', bg: 'bg-rose-500' };
    
    const hasLetters = /[a-zA-Z]/.test(pwd);
    const hasNumbers = /\d/.test(pwd);
    const hasSpecial = /[^a-zA-Z0-9]/.test(pwd);
    
    if (hasLetters && hasNumbers && hasSpecial && pwd.length >= 10) {
      return { label: 'Strong', color: 'text-emerald-600', bg: 'bg-emerald-500' };
    }
    if (hasLetters && hasNumbers) {
      return { label: 'Fair', color: 'text-amber-600', bg: 'bg-amber-500' };
    }
    return { label: 'Weak', color: 'text-rose-600', bg: 'bg-rose-500' };
  };

  const strength = getPasswordStrength(password);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    // 1. Required Checks
    if (!fullName.trim()) newErrors.fullName = 'Full Name is required';
    if (!phone.trim()) {
      newErrors.phone = 'Phone Number is required';
    } else {
      // Validate starts with +254 and is followed by exactly 9 digits
      const phoneRegex = /^\+254\d{9}$/;
      if (!phoneRegex.test(phone)) {
        newErrors.phone = 'Format must be +254 followed by exactly 9 digits';
      }
    }

    if (!nationalId.trim()) {
      newErrors.nationalId = 'National ID Number is required';
    } else if (!/^\d+$/.test(nationalId)) {
      newErrors.nationalId = 'National ID must be numeric only';
    }

    if (!address.trim()) newErrors.address = 'Physical Address is required';
    
    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Confirm Password is required';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      showToast('Please fix errors in the form.', 'error');
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      // No username field in this form — the backend accepts a null
      // username and falls back to phone number as the login handle.
      await registerMember({
        fullName: fullName.trim(),
        phoneNumber: phone.trim(),
        nationalId: nationalId.trim(),
        address: address.trim(),
        password,
      });
      setIsSuccess(true);
      showToast('Account registered successfully!', 'success');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Registration failed. Try again.';
      showToast(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center p-6 text-center bg-[#FAF7F2] h-full" id="signup-success-state">
        <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 mb-4 shadow-sm animate-pulse">
          <Check className="w-8 h-8 animate-scaleUp" />
        </div>
        <h2 className="font-serif font-black text-xl text-stone-900 mb-2">
          Registration Complete!
        </h2>
        <p className="text-xs text-stone-500 max-w-xs leading-relaxed mb-6">
          Your account has been registered. You can now access your Member Dashboard.
        </p>
        <button
          onClick={() => onNavigate('/member/login')}
          className="w-full bg-[#C85A32] hover:bg-[#B34E29] text-white font-black py-3 px-4 rounded-xl text-xs shadow-lg active:scale-98 transition-all"
        >
          Go to Login
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-5 py-6 bg-[#FAF7F2]" id="signup-form-container">
      {/* App Header */}
      <div className="text-center mb-6">
        <div className="w-10 h-10 rounded-2xl bg-[#C85A32] flex items-center justify-center text-white font-serif font-black text-lg shadow-md mx-auto mb-2">
          S
        </div>
        <h1 className="font-serif font-black text-base text-stone-900 leading-none">
          Soma LMS
        </h1>
        <h2 className="text-xs font-serif font-black text-stone-600 mt-2">
          Create your account
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Full Name */}
        <div className="text-left">
          <label className="block text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1">
            Full Name
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (errors.fullName) setErrors(prev => ({ ...prev, fullName: '' }));
            }}
            placeholder="e.g. Caleb Macharia"
            className={`w-full px-3.5 py-2.5 bg-white border ${
              errors.fullName ? 'border-red-500 focus:border-red-500' : 'border-[#EAE3D5] focus:border-[#C85A32]'
            } text-stone-800 rounded-xl font-medium text-xs focus:outline-none`}
          />
          {errors.fullName && (
            <p className="text-[10px] text-red-500 mt-1 font-semibold flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> {errors.fullName}
            </p>
          )}
        </div>

        {/* Phone Number */}
        <div className="text-left">
          <label className="block text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1">
            Phone Number
          </label>
          <input
            type="text"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (errors.phone) setErrors(prev => ({ ...prev, phone: '' }));
            }}
            placeholder="+254XXXXXXXXX"
            className={`w-full px-3.5 py-2.5 bg-white border ${
              errors.phone ? 'border-red-500 focus:border-red-500' : 'border-[#EAE3D5] focus:border-[#C85A32]'
            } text-stone-800 rounded-xl font-mono font-bold text-xs focus:outline-none`}
          />
          {errors.phone && (
            <p className="text-[10px] text-red-500 mt-1 font-semibold flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> {errors.phone}
            </p>
          )}
        </div>

        {/* National ID */}
        <div className="text-left">
          <label className="block text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1">
            National ID Number
          </label>
          <input
            type="text"
            value={nationalId}
            onChange={(e) => {
              setNationalId(e.target.value);
              if (errors.nationalId) setErrors(prev => ({ ...prev, nationalId: '' }));
            }}
            placeholder="e.g. 31234567"
            className={`w-full px-3.5 py-2.5 bg-white border ${
              errors.nationalId ? 'border-red-500 focus:border-red-500' : 'border-[#EAE3D5] focus:border-[#C85A32]'
            } text-stone-800 rounded-xl font-mono font-bold text-xs focus:outline-none`}
          />
          {errors.nationalId && (
            <p className="text-[10px] text-red-500 mt-1 font-semibold flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> {errors.nationalId}
            </p>
          )}
        </div>

        {/* Physical Address */}
        <div className="text-left">
          <label className="block text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1">
            Physical Address
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              if (errors.address) setErrors(prev => ({ ...prev, address: '' }));
            }}
            placeholder="e.g. Kilimani, Nairobi"
            className={`w-full px-3.5 py-2.5 bg-white border ${
              errors.address ? 'border-red-500 focus:border-red-500' : 'border-[#EAE3D5] focus:border-[#C85A32]'
            } text-stone-800 rounded-xl font-medium text-xs focus:outline-none`}
          />
          {errors.address && (
            <p className="text-[10px] text-red-500 mt-1 font-semibold flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> {errors.address}
            </p>
          )}
        </div>

        {/* Password */}
        <div className="text-left">
          <label className="block text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1">
            Password (Min 8 Characters)
          </label>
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

          {/* Live Strength Indicator */}
          {password.length > 0 && (
            <div className="mt-2 flex items-center gap-2">
              <span className="text-[9px] font-black text-stone-400 uppercase tracking-wider">
                Strength:
              </span>
              <div className="flex gap-1 flex-1 max-w-[120px] h-1.5 items-center">
                <div className={`h-full flex-1 rounded-sm ${strength.bg}`} />
                <div className={`h-full flex-1 rounded-sm ${password.length >= 8 && strength.label !== 'Weak' ? strength.bg : 'bg-stone-200'}`} />
                <div className={`h-full flex-1 rounded-sm ${password.length >= 8 && strength.label === 'Strong' ? strength.bg : 'bg-stone-200'}`} />
              </div>
              <span className={`text-[10px] font-extrabold ${strength.color}`}>
                {strength.label}
              </span>
            </div>
          )}
        </div>

        {/* Confirm Password */}
        <div className="text-left">
          <label className="block text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1">
            Confirm Password
          </label>
          <div className="relative">
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (errors.confirmPassword) setErrors(prev => ({ ...prev, confirmPassword: '' }));
              }}
              placeholder="••••••••"
              className={`w-full pl-3.5 pr-10 py-2.5 bg-white border ${
                errors.confirmPassword ? 'border-red-500 focus:border-red-500' : 'border-[#EAE3D5] focus:border-[#C85A32]'
              } text-stone-800 rounded-xl font-medium text-xs focus:outline-none`}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3.5 top-1/2 transform -translate-y-1/2 text-stone-400 hover:text-stone-600 focus:outline-none"
            >
              {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="text-[10px] text-red-500 mt-1 font-semibold flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> {errors.confirmPassword}
            </p>
          )}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-[#C85A32] hover:bg-[#B34E29] text-white font-black py-3 px-4 rounded-xl text-xs shadow-lg active:scale-98 transition-all mt-4 disabled:opacity-60"
        >
          {isSubmitting ? 'Creating account...' : 'Sign Up'}
        </button>
      </form>

      {/* Already have account link */}
      <div className="text-center mt-6">
        <button
          onClick={() => onNavigate('/member/login')}
          className="text-stone-500 hover:text-[#C85A32] text-xs font-bold transition-all"
        >
          Already have an account? <span className="underline decoration-1 decoration-amber-600">Log in</span>
        </button>
      </div>
    </div>
  );
}
