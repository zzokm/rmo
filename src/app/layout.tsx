import type { Metadata } from 'next';
import { Inter, Source_Sans_3 } from 'next/font/google';
import './globals.css';
import { AppWrapper } from '@/components/layout/AppWrapper';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const sourceSans = Source_Sans_3({
  subsets: ['latin'],
  variable: '--font-source-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'RMO · Revenue & Sales Operations Platform',
  description: 'Enterprise Sales Performance, Pipeline Forecasting and Order Fulfillment Operations.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${sourceSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#f4f5f4] text-[#252925] flex flex-col font-sans">
        <AppWrapper>{children}</AppWrapper>
      </body>
    </html>
  );
}
