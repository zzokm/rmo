'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { setStoredAuth } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState('s.ahmed@rmo.com');
  const [password, setPassword] = useState('•••••••••••••');
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const userRole =
      email.toLowerCase().includes('manager') || email.toLowerCase().includes('vance')
        ? 'Sales Manager'
        : 'Sales Representative';

    const formattedName = email
      .split('@')[0]
      .split('.')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');

    setStoredAuth({
      email,
      name: formattedName || 'Sarah Ahmed',
      role: userRole,
      branch: 'Denver (HQ)',
    });

    toast('Signed In', {
      message: `Signed in as ${email}`,
      type: 'success',
    });

    router.push('/');
  };

  return (
    <div className="min-h-screen w-full bg-[#f4f5f4] flex items-center justify-center p-4 select-none font-sans overflow-auto">
      {/* Centered Canvas Box */}
      <div className="w-[1100px] h-[620px] relative bg-[#f4f5f4] border border-[#828c6f] rounded-[8px] overflow-hidden shadow-sm shrink-0">
        {/* RMO Logo */}
        <div className="absolute left-[380px] top-[57px] w-[340px] h-[101px] flex items-center justify-center pointer-events-none">
          <Image
            src="/rmo-logo-dark.png"
            alt="Ridgeline Mountain Outfitters"
            width={340}
            height={101}
            priority
            className="object-contain w-full h-full"
          />
        </div>

        {/* Main Login Card */}
        <div className="absolute left-[358px] top-[157px] w-[384px] h-[420px] bg-[#e1e3de] rounded-[20px] border border-[#2a5d34] shadow-none">
          <form onSubmit={handleLogin} className="w-full h-full relative">
            {/* Sign In Heading */}
            <h1 className="absolute top-[48px] left-0 right-0 text-center text-[32px] font-bold text-[#2a5d34] tracking-normal leading-none font-['Source_Sans_3',sans-serif]">
              Sign In
            </h1>

            {/* Email Label */}
            <label className="absolute left-[64px] top-[116px] text-[18px] font-normal text-black leading-none font-['Source_Sans_3',sans-serif]">
              Email
            </label>

            {/* Email Input */}
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="absolute left-[47px] top-[139px] w-[290px] h-[47px] bg-[#f3f4f1] border border-[#183e2c] rounded-[15px] px-3.5 text-[#666666] text-[16px] outline-none font-['Source_Sans_3',sans-serif] focus:border-[#2a5d34]"
            />

            {/* Password Label */}
            <label className="absolute left-[64px] top-[213px] text-[18px] font-normal text-black leading-none font-['Source_Sans_3',sans-serif]">
              Password
            </label>

            {/* Password Input */}
            <div className="absolute left-[47px] top-[234px] w-[290px] h-[47px] bg-[#f3f4f1] border border-[#183e2c] rounded-[15px] flex items-center justify-between px-3.5 focus-within:border-[#2a5d34]">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-[230px] h-full bg-transparent text-[#666666] text-[18px] tracking-widest outline-none font-['Source_Sans_3',sans-serif]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-[#252925] hover:text-black cursor-pointer p-0.5"
                aria-label="Toggle password visibility"
              >
                <svg
                  className="w-5 h-5 text-[#252925]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </button>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              className="absolute left-[47px] top-[304px] w-[290px] h-[48px] bg-[#346147] hover:bg-[#2c533c] text-white rounded-[15px] text-[22px] font-bold flex items-center justify-center transition-colors cursor-pointer shadow-none font-['Source_Sans_3',sans-serif]"
            >
              Login
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
