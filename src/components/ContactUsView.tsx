import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
} from 'lucide-react';
import type { ContactInquiryRecord, UserProfile } from '../types/agro';
import { MANDALS } from '../data/seedData';

interface ContactUsViewProps {
  currentUser: UserProfile | null;
  selectedMandal: string;
  onSubmitInquiry: (payload: {
    name: string;
    phone: string;
    email: string;
    mandal: string;
    topic: string;
    message: string;
  }) => Promise<ContactInquiryRecord>;
}

export const ContactUsView: React.FC<ContactUsViewProps> = ({
  currentUser,
  selectedMandal,
  onSubmitInquiry,
}) => {
  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [mandal, setMandal] = useState(
    selectedMandal === 'All Mandals' ? 'Siddipet Mandal' : selectedMandal
  );
  const [topic, setTopic] = useState('Equipment Rental Support');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<ContactInquiryRecord | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !message.trim()) {
      setError('Please enter your name and your message or question.');
      return;
    }
    setSubmitting(true);
    try {
      const record = await onSubmitInquiry({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        mandal,
        topic,
        message: message.trim(),
      });
      setSubmitted(record);
      setMessage('');
    } catch {
      setError('Unable to send inquiry right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FAF9F5] min-h-[calc(100vh-64px)] py-10">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="pb-6 border-b border-[#E5E3DC] max-w-2xl">
          <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#2D5A43]">
            Farmer &amp; Partner Support
          </span>
          <h1 className="mt-1 text-[28px] sm:text-[34px] font-bold text-[#143A28] tracking-[-0.02em]">
            Contact Agro Connect
          </h1>
          <p className="mt-1.5 text-[15px] text-[#45534B]">
            Reach our Siddipet headquarters or mandal field coordinators for rental booking help, RC verification status, agri-input orders, or dealership onboarding.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Inquiry Form */}
          <div className="lg:col-span-7 bg-white border border-[#E5E3DC] rounded-[12px] p-6 sm:p-8">
            <h2 className="text-[19px] font-bold text-[#143A28] mb-1">
              Send Us a Message
            </h2>
            <p className="text-[13.5px] text-[#55635B] mb-5">
              Our Telugu &amp; English farmer desk calls back within 2 hours during operating hours.
            </p>

            {submitted ? (
              <div className="py-8 text-center space-y-3.5" data-testid="contact-submitted">
                <CheckCircle2 className="w-11 h-11 text-[#143A28] mx-auto" />
                <h3 className="text-[19px] font-bold text-[#143A28]">Message Received</h3>
                <p className="text-[13.5px] text-[#45534B] max-w-md mx-auto">
                  Ticket <strong className="font-mono">{submitted.id}</strong> has been assigned to
                  our {submitted.mandal} helpdesk. We will contact you shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(null)}
                  className="px-4 py-2 rounded-lg border border-[#143A28] text-[#143A28] text-[13px] font-semibold cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="cnt-name" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                      Full Name
                    </label>
                    <input
                      id="cnt-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. K. Mallesham"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cnt-phone" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                      Phone / WhatsApp Number
                    </label>
                    <input
                      id="cnt-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98480 12345"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cnt-email" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                      Email Address (optional)
                    </label>
                    <input
                      id="cnt-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="farmer@village.in"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cnt-mandal" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                      Village / Mandal
                    </label>
                    <select
                      id="cnt-mandal"
                      value={mandal}
                      onChange={(e) => setMandal(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    >
                      {MANDALS.map((m) => (
                        <option key={m.id} value={m.name}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="cnt-topic" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                    Inquiry Topic
                  </label>
                  <select
                    id="cnt-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                  >
                    <option value="Equipment Rental Support">Equipment Rental Support</option>
                    <option value="Seeds & Agri-Input Order">Seeds &amp; Agri-Input Order</option>
                    <option value="Tractor Owner RC Verification">Tractor Owner RC Verification</option>
                    <option value="Wholesale & Dealer Partnership">Wholesale &amp; Dealer Partnership</option>
                    <option value="Drone Spraying / Soil Testing">Drone Spraying / Soil Testing</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="cnt-msg" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                    Message
                  </label>
                  <textarea
                    id="cnt-msg"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your booking ID, village name, or how our field team can assist..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-[12.5px] text-[#9B2C2C] bg-[#FDF2F2] border border-[#F5C6C6] rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[14px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Sending...' : 'Submit Inquiry'}
                </button>
              </form>
            )}
          </div>

          {/* Right: Direct Helplines & Siddipet HQ Location Card */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-6 space-y-4">
              <h2 className="text-[17px] font-bold text-[#143A28]">Direct Support Channels</h2>

              <div className="space-y-3.5 text-[13.5px]">
                <div className="flex items-start gap-3">
                  <Phone className="w-4.5 h-4.5 text-[#2D5A43] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#143A28]">Toll-Free Farmer Helpline</p>
                    <p className="font-mono text-[#45534B]">1800-419-2026 · +91 8457 224 890</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MessageSquare className="w-4.5 h-4.5 text-[#2D5A43] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#143A28]">WhatsApp Dispatch &amp; RC Desk</p>
                    <p className="font-mono text-[#45534B]">+91 98480 20260 (Telugu / English / Hindi)</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-4.5 h-4.5 text-[#2D5A43] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#143A28]">Email Support &amp; B2B Desk</p>
                    <p className="text-[#45534B]">helpdesk@agroconnect.in · b2b@agroconnect.in</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-4.5 h-4.5 text-[#2D5A43] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#143A28]">Mandal Helpdesk Hours</p>
                    <p className="text-[#45534B]">Monday – Sunday, 6:30 AM to 8:30 PM IST</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Siddipet HQ Location Card */}
            <div className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
              <div className="h-44 bg-[#EFECE3] relative p-4 flex flex-col justify-between">
                <svg
                  viewBox="0 0 400 180"
                  className="absolute inset-0 w-full h-full opacity-55 pointer-events-none"
                  aria-hidden="true"
                >
                  <path d="M0 110 Q 140 85 260 105 T 400 75" stroke="#C8C4B6" strokeWidth="4" fill="none" />
                  <path d="M165 0 L 195 180" stroke="#D7D3C5" strokeWidth="3" fill="none" />
                  <rect x="35" y="24" width="90" height="52" rx="4" fill="#E3E6DA" />
                  <rect x="240" y="25" width="120" height="56" rx="4" fill="#E3E6DA" />
                </svg>
                <span className="relative self-start bg-white/95 border border-[#E5E3DC] px-2.5 py-1 rounded-md text-[11.5px] font-semibold text-[#143A28]">
                  Telangana Operations HQ
                </span>
                <div className="relative self-center bg-[#143A28] text-white px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 text-[12px] font-semibold">
                  <MapPin className="w-3.5 h-3.5 text-[#D99B26]" />
                  Agro Connect Hub · Siddipet Market Yard Rd
                </div>
              </div>
              <div className="p-5 space-y-1 text-[13px] text-[#45534B]">
                <p className="font-bold text-[#143A28]">Agro Connect Network Pvt. Ltd.</p>
                <p>Plot 14, Opposite Agricultural Market Yard, Medak Road</p>
                <p>Siddipet, Telangana — 502103</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
