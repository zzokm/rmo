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
    <div className="min-h-screen w-full bg-[#f4f5f4] flex flex-col items-center justify-center p-3 sm:p-6 select-none font-sans overflow-x-hidden">
      {/* Responsive Canvas Box */}
      <div className="w-full max-w-[400px] lg:max-w-none lg:w-[1100px] lg:h-[620px] flex flex-col items-center lg:block lg:relative bg-[#f4f5f4] border border-[#828c6f]/60 lg:border-[#828c6f] rounded-[16px] lg:rounded-[8px] p-6 sm:p-8 lg:p-0 overflow-hidden shadow-sm shrink-0">
        {/* RMO Logo */}
        <div className="w-[260px] sm:w-[320px] lg:w-[340px] h-[75px] sm:h-[90px] lg:h-[101px] flex items-center justify-center pointer-events-none mb-6 lg:mb-0 lg:absolute lg:left-[380px] lg:top-[57px]">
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
        <div className="w-full max-w-[384px] lg:w-[384px] lg:h-[420px] bg-[#e1e3de] rounded-[20px] border border-[#2a5d34] p-5 sm:p-7 lg:p-0 shadow-none lg:absolute lg:left-[358px] lg:top-[157px]">
          <form onSubmit={handleLogin} className="w-full lg:h-full flex flex-col lg:block lg:relative">
            {/* Sign In Heading */}
            <h1 className="text-[28px] sm:text-[32px] font-bold text-[#2a5d34] text-center tracking-normal leading-none mb-5 lg:mb-0 lg:absolute lg:top-[48px] lg:left-0 lg:right-0 font-['Source_Sans_3',sans-serif]">
              Sign In
            </h1>

            {/* Email Field */}
            <div className="flex flex-col mb-4 lg:mb-0">
              <label className="text-[16px] sm:text-[18px] font-normal text-black leading-none mb-1.5 lg:mb-0 lg:absolute lg:left-[64px] lg:top-[116px] font-['Source_Sans_3',sans-serif]">
                Email
              </label>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full lg:w-[290px] h-[47px] bg-[#f3f4f1] border border-[#183e2c] rounded-[15px] px-3.5 text-[#666666] text-[16px] outline-none font-['Source_Sans_3',sans-serif] focus:border-[#2a5d34] lg:absolute lg:left-[47px] lg:top-[139px]"
              />
            </div>

            {/* Password Field */}
            <div className="flex flex-col mb-6 lg:mb-0">
              <label className="text-[16px] sm:text-[18px] font-normal text-black leading-none mb-1.5 lg:mb-0 lg:absolute lg:left-[64px] lg:top-[213px] font-['Source_Sans_3',sans-serif]">
                Password
              </label>
              <div className="w-full lg:w-[290px] h-[47px] bg-[#f3f4f1] border border-[#183e2c] rounded-[15px] flex items-center justify-between px-3.5 focus-within:border-[#2a5d34] lg:absolute lg:left-[47px] lg:top-[234px]">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-[200px] sm:w-[230px] h-full bg-transparent text-[#666666] text-[18px] tracking-widest outline-none font-['Source_Sans_3',sans-serif]"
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
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                    />
                  </svg>
                </button>
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              className="w-full lg:w-[290px] h-[48px] bg-[#346147] hover:bg-[#2c533c] text-white rounded-[15px] text-[20px] sm:text-[22px] font-bold flex items-center justify-center transition-colors cursor-pointer shadow-none font-['Source_Sans_3',sans-serif] lg:absolute lg:left-[47px] lg:top-[304px]"
            >
              Login
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
