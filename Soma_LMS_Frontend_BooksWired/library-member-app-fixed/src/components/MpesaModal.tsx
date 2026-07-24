/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Smartphone, CheckCircle, ShieldAlert, ArrowRight, Loader2, CreditCard, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface MpesaModalProps {
  isOpen: boolean;
  amount: number;
  description: string;
  onSuccess: (transactionId: string) => void;
  onClose: () => void;
}

export default function MpesaModal({
  isOpen,
  amount,
  description,
  onSuccess,
  onClose,
}: MpesaModalProps) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [step, setStep] = useState<'input' | 'push_sent' | 'pin_prompt' | 'processing' | 'success'>('input');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [txId, setTxId] = useState('');

  // Generate random transaction ID
  useEffect(() => {
    if (isOpen) {
      setStep('input');
      setPin('');
      setError('');
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let result = 'K'; // Safaricom transaction code prefix for current year
      for (let i = 0; i < 9; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      setTxId(result);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Handle number submit, moves to STK push simulation
  const handleInitiate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^(?:254|\+254|0)?(7|1)\d{8}$/.test(phoneNumber)) {
      setError('Please enter a valid Safaricom number (e.g., 0712345678)');
      return;
    }
    setError('');
    setStep('push_sent');

    // Automatically trigger PIN prompt after 2 seconds to simulate STK push banner tap
    setTimeout(() => {
      setStep('pin_prompt');
    }, 2500);
  };

  // Keyboard helper for PIN input
  const handleKeyPress = (num: string) => {
    if (pin.length < 4) {
      const nextPin = pin + num;
      setPin(nextPin);
      if (nextPin.length === 4) {
        // Automatically submit PIN
        setStep('processing');
        setTimeout(() => {
          setStep('success');
        }, 2000);
      }
    }
  };

  const handleBackspace = () => {
    setPin(pin.slice(0, -1));
  };

  return (
    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex flex-col justify-end p-0 font-sans">
      
      {/* Animated Dropdown STK Push Banner Simulation */}
      <AnimatePresence>
        {step === 'push_sent' && (
          <motion.div
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 16, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            transition={{ type: 'spring', damping: 15 }}
            className="absolute top-0 left-4 right-4 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 shadow-2xl z-55 text-white"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-sm tracking-wide shrink-0">
                M
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs tracking-wide text-emerald-400">SIMULATED STK PUSH</span>
                  <span className="text-[10px] text-zinc-400">now</span>
                </div>
                <p className="text-xs font-semibold text-zinc-200 mt-0.5 leading-snug">
                  Do you want to pay KSh {amount.toLocaleString()} to Lumina Library? Enter PIN.
                </p>
              </div>
            </div>
            <div className="mt-2 text-center text-[10px] text-zinc-500 animate-pulse">
              Simulating Secure Safaricom Push Overlay...
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Modal Sheet */}
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="w-full bg-white rounded-t-[32px] p-6 pb-8 border-t border-zinc-100 flex flex-col max-h-[85%] overflow-y-auto"
        style={{ boxShadow: '0 -10px 25px rgba(0, 0, 0, 0.15)' }}
      >
        {/* Header decoration */}
        <div className="w-12 h-1.5 bg-zinc-200 rounded-full mx-auto mb-4" />

        {/* M-Pesa Brand Bar */}
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4 mb-5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-extrabold text-sm tracking-tighter">
              m
            </div>
            <div>
              <h4 className="font-bold text-sm text-zinc-800 tracking-tight">M-Pesa Express</h4>
              <p className="text-[10px] text-emerald-600 font-semibold tracking-wider uppercase">Lumina Library Paybill</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-xs font-semibold text-zinc-400 hover:text-zinc-600 px-2 py-1 rounded"
          >
            Cancel
          </button>
        </div>

        {/* Steps */}
        {step === 'input' && (
          <form onSubmit={handleInitiate} className="flex flex-col gap-4">
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-center">
              <span className="text-xs text-emerald-800 font-medium">{description}</span>
              <div className="text-2xl font-serif font-extrabold text-[#2C2520] mt-1">
                KSh {amount.toLocaleString()}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-600 mb-1.5">Safaricom Mobile Number</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-sm text-zinc-400">
                  +254
                </span>
                <input
                  type="tel"
                  placeholder="712345678"
                  value={phoneNumber}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/\D/g, '');
                    setPhoneNumber(cleaned);
                  }}
                  className="w-full pl-16 pr-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl font-mono text-sm font-bold tracking-widest text-zinc-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                  required
                />
              </div>
              <p className="text-[10px] text-zinc-400 mt-1">
                An STK Push request will be prompted on this line for KSh {amount.toLocaleString()}.
              </p>
              {error && (
                <p className="text-xs font-semibold text-red-600 mt-1.5 flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>{error}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/10 active:scale-[0.98] transition-all"
            >
              <span>Send M-Pesa Prompt</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {step === 'push_sent' && (
          <div className="flex flex-col items-center justify-center py-8 text-center gap-4">
            <div className="relative w-16 h-16 flex items-center justify-center">
              <Loader2 className="w-16 h-16 text-emerald-500 animate-spin absolute" />
              <Smartphone className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h4 className="font-bold text-zinc-800 text-sm">Awaiting Response...</h4>
              <p className="text-xs text-zinc-500 mt-1 max-w-xs mx-auto">
                We have sent an STK push transaction request to <span className="font-mono font-bold text-zinc-700">0{phoneNumber.slice(-9)}</span>. Please look at the top of the mobile screen.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep('pin_prompt')}
              className="text-xs text-emerald-600 hover:text-emerald-700 font-bold underline mt-2"
            >
              Didn't see prompt? Open PIN Screen manually
            </button>
          </div>
        )}

        {step === 'pin_prompt' && (
          <div className="flex flex-col gap-4">
            <div className="bg-zinc-50 border border-zinc-100 rounded-2xl p-3 text-center">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">ENTER M-PESA PIN</div>
              <div className="text-xs font-semibold text-zinc-700 mt-0.5">Pay KSh {amount.toLocaleString()} to Lumina Library</div>
              
              {/* PIN circles indicator */}
              <div className="flex justify-center gap-4 my-3">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`w-3.5 h-3.5 rounded-full border border-zinc-300 transition-all ${
                      pin.length > idx ? 'bg-emerald-600 scale-110 border-emerald-600' : 'bg-white'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Custom PIN Pad keyboard for authentic smartphone feel */}
            <div className="grid grid-cols-3 gap-2 mx-auto max-w-xs w-full">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleKeyPress(num)}
                  className="bg-zinc-100 hover:bg-zinc-200 active:bg-zinc-300 text-zinc-800 font-bold py-3.5 rounded-xl text-base transition-all"
                >
                  {num}
                </button>
              ))}
              <div className="flex items-center justify-center p-2 text-zinc-400">
                <Lock className="w-4 h-4 text-zinc-400" />
              </div>
              <button
                type="button"
                onClick={() => handleKeyPress('0')}
                className="bg-zinc-100 hover:bg-zinc-200 active:bg-zinc-300 text-zinc-800 font-bold py-3.5 rounded-xl text-base transition-all"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                className="bg-zinc-100 hover:bg-zinc-200 text-zinc-600 font-bold py-3.5 rounded-xl text-xs transition-all flex items-center justify-center"
              >
                Del
              </button>
            </div>
          </div>
        )}

        {step === 'processing' && (
          <div className="flex flex-col items-center justify-center py-10 text-center gap-4">
            <div className="w-14 h-14 rounded-full bg-emerald-50 flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            </div>
            <div>
              <h4 className="font-bold text-zinc-800 text-sm">Processing Payment...</h4>
              <p className="text-xs text-zinc-500 mt-1">
                Authenticating PIN and securing transaction. Please hold on...
              </p>
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="flex flex-col gap-4 text-center">
            <div className="flex flex-col items-center justify-center py-4">
              <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 mb-3 animate-bounce">
                <CheckCircle className="w-7 h-7" />
              </div>
              <h4 className="font-serif font-extrabold text-zinc-800 text-base">Transaction Successful</h4>
              <p className="text-[10px] text-zinc-400 uppercase tracking-widest mt-0.5">Receipt Generated</p>
            </div>

            {/* Simulated Receipt Slip */}
            <div 
              className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 text-left font-mono text-xs flex flex-col gap-2 relative overflow-hidden"
              style={{
                backgroundImage: 'radial-gradient(circle at 100% 150%, #FAF7F2 24px, transparent 24px), radial-gradient(circle at 0% 150%, #FAF7F2 24px, transparent 24px)'
              }}
            >
              {/* Receipt teeth top visual effect */}
              <div className="absolute top-0 left-0 right-0 h-1 flex justify-between overflow-hidden">
                {Array.from({ length: 20 }).map((_, i) => (
                  <div key={i} className="w-2 h-2 bg-white rotate-45 transform -translate-y-1" />
                ))}
              </div>

              <div className="flex justify-between border-b border-zinc-200 border-dashed pb-2 mt-1">
                <span className="text-zinc-400 font-sans">TX REF</span>
                <span className="font-bold text-zinc-800">{txId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400 font-sans">Merchant</span>
                <span className="font-bold text-zinc-800 font-sans">Lumina Library</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400 font-sans">Phone Number</span>
                <span className="font-bold text-zinc-800">2547****{phoneNumber.slice(-4)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400 font-sans">Type</span>
                <span className="font-bold text-zinc-800 font-sans">{description}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 border-dashed pt-2 mt-1">
                <span className="text-zinc-700 font-bold font-sans">Amount Paid</span>
                <span className="font-extrabold text-emerald-600 text-sm">KSh {amount.toLocaleString()}</span>
              </div>
            </div>

            <button
              onClick={() => onSuccess(txId)}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 px-4 rounded-xl text-xs shadow-lg shadow-emerald-600/15 transition-all"
            >
              Done & Return
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
