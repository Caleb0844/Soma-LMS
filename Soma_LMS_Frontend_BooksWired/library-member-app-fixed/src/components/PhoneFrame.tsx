/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface PhoneFrameProps {
  children: React.ReactNode;
}

/**
 * Full desktop web layout — no more centered phone-shaped card.
 * Mobile-app framing will be reintroduced separately later for the
 * actual React Native build; this is the web target for now.
 */
export default function PhoneFrame({ children }: PhoneFrameProps) {
  return (
    <div className="min-h-screen w-full bg-[#FAF7F2] dark:bg-stone-950 text-[#2C2520] dark:text-stone-100 selection:bg-[#C85A32]/10 flex flex-col">
      {children}
    </div>
  );
}
