import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Handshake,
  MapPin,
  ShieldCheck,
  Sprout,
} from 'lucide-react';
import type { AppView } from '../types/agro';
import { HERO_IMAGE } from '../data/seedData';
import { IMG_SERVICES } from '../data/agriCatalogData';
import { AgroLogo, ResilientImage } from './AgroLogo';

interface AboutUsViewProps {
  onNavigate: (view: AppView) => void;
}

const NETWORK_STATS = [
  { value: '180+', label: 'RC-Verified Tractor Owners' },
  { value: '42', label: 'Villages Across 4 Mandals' },
  { value: '4,800+', label: 'Completed Field Bookings' },
  { value: '100%', label: 'Batch-Verified Agri-Inputs' },
];

const CORE_VALUES = [
  {
    icon: ShieldCheck,
    title: 'Document-Backed Verification',
    desc: 'Every tractor owner submits a valid Transport Registration Certificate (RC) and daylight machine photographs before receiving the gold Verified Owner badge.',
  },
  {
    icon: Handshake,
    title: 'Zero Commission Without Completion',
    desc: 'Listing machinery on Agro Connect is free. Tractor owners pay our agreed 5% service fee strictly on completed field jobs—never on inquiries or cancellations.',
  },
  {
    icon: Sprout,
    title: 'Genuine Seeds & Soil-First Inputs',
    desc: 'We partner directly with authorized seed houses, IFFCO/Coromandel depots, and NPOP organic FPOs so farmers never face counterfeit packs during sowing week.',
  },
  {
    icon: MapPin,
    title: 'Built for Village & Mandal Reality',
    desc: 'Upfront diesel and operator clarity, Telugu-friendly mandal helpdesks, and local 5–25 km dispatch make technology work smoothly at the farm bund.',
  },
];

export const AboutUsView: React.FC<AboutUsViewProps> = ({ onNavigate }) => {
  return (
    <div className="bg-[#FAF9F5] min-h-[calc(100vh-64px)] py-10">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Top Story Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pb-10 border-b border-[#E5E3DC]">
          <div className="lg:col-span-6 space-y-5">
            <AgroLogo showSubtext />
            <h1 className="text-[32px] sm:text-[40px] font-bold text-[#143A28] tracking-[-0.025em] leading-[1.12]">
              Fair farm machinery access and honest agri-inputs for every mandal.
            </h1>
            <p className="text-[15.5px] text-[#45534B] leading-relaxed">
              Founded in 2026 in Siddipet, Telangana, Agro Connect bridges two persistent gaps in local Indian agriculture: smallholder farmers struggling to find reliable tractors during peak paddy and cotton windows, and tractor owners sitting idle between nearby villages.
            </p>
            <p className="text-[15px] text-[#45534B] leading-relaxed">
              Today, Agro Connect operates as a unified agricultural network—combining RC-verified local machinery rentals, authorized dealer equipment sales, lab-tested seeds, fertilizers, organic inputs, and on-ground field services under one clear, transparent roof.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('equipment')}
                className="px-5 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                Explore Nearby Equipment
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('become-dealer')}
                className="px-5 py-2.5 rounded-lg border border-[#143A28] text-[#143A28] hover:bg-white text-[13.5px] font-semibold cursor-pointer"
              >
                Join as Owner or Dealer
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-12 gap-4">
            <div className="col-span-12 sm:col-span-7 rounded-[12px] overflow-hidden border border-[#E5E3DC] h-64 sm:h-80 bg-white">
              <ResilientImage
                src={HERO_IMAGE}
                alt="Tractor working in sunlit Telangana farmland"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="col-span-12 sm:col-span-5 rounded-[12px] overflow-hidden border border-[#E5E3DC] h-64 sm:h-80 bg-white">
              <ResilientImage
                src={IMG_SERVICES}
                alt="Field agronomy and drone spraying operations"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Verified Partner Network Stats */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {NETWORK_STATS.map((stat) => (
            <div
              key={stat.label}
              className="bg-white border border-[#E5E3DC] rounded-[12px] p-6"
            >
              <p className="font-mono text-[28px] sm:text-[32px] font-bold text-[#143A28] tabular-nums">
                {stat.value}
              </p>
              <p className="text-[13.5px] text-[#55635B] mt-1">{stat.label}</p>
            </div>
          ))}
        </section>

        {/* Community Values & Operating Principles */}
        <section className="space-y-6">
          <div className="max-w-2xl">
            <h2 className="text-[24px] font-bold text-[#143A28] tracking-[-0.02em]">
              How We Earn Farmer Trust Every Season
            </h2>
            <p className="text-[14.5px] text-[#55635B] mt-1">
              Clear rules on fuel, driver charges, RC verification, and authentic input sourcing—written in plain language.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {CORE_VALUES.map((val) => {
              const Icon = val.icon;
              return (
                <div
                  key={val.title}
                  className="bg-white border border-[#E5E3DC] rounded-[12px] p-6 space-y-3"
                >
                  <span className="w-10 h-10 rounded-lg bg-[#EFECE3] text-[#143A28] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </span>
                  <h3 className="text-[17px] font-bold text-[#143A28]">{val.title}</h3>
                  <p className="text-[13.5px] text-[#45534B] leading-relaxed">{val.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Leadership & Ground Team Note */}
        <section className="bg-white border border-[#E5E3DC] rounded-[12px] p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-[20px] font-bold text-[#143A28]">
              Mandal-Level Operations &amp; Agronomy Desk
            </h2>
            <p className="text-[14px] text-[#45534B] leading-relaxed">
              Our field coordinators operate directly out of Siddipet, Gajwel, Narsampet, and Huzurabad agricultural hubs—verifying tractor RCs in person, auditing partner warehouses, and supporting FPO bulk deliveries.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-[13px] text-[#2D5A43] font-medium">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                In-person RC &amp; machine checks
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                B.Sc Agriculture field advisors
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                7-day sowing season helpline
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="px-5 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13.5px] font-semibold whitespace-nowrap cursor-pointer"
          >
            Contact Mandal Desk
          </button>
        </section>
      </div>
    </div>
  );
};
