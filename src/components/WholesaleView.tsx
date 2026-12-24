import React, { useState, useEffect } from 'react';
import {
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  Truck,
  Warehouse,
} from 'lucide-react';
import type { UserProfile, WholesaleQuoteRecord } from '../types/agro';
import { IMG_WHOLESALE, WHOLESALE_TIERS } from '../data/agriCatalogData';
import { MANDALS } from '../data/seedData';
import { ResilientImage } from './AgroLogo';

interface WholesaleViewProps {
  quotes: WholesaleQuoteRecord[];
  currentUser: UserProfile | null;
  selectedMandal: string;
  prefilledInterest?: string;
  onSubmitQuote: (payload: {
    organizationName: string;
    orgType: WholesaleQuoteRecord['orgType'];
    contactName: string;
    phone: string;
    gstNumber: string;
    mandal: string;
    categoryInterest: string;
    estimatedOrderValue: string;
    notes: string;
  }) => Promise<WholesaleQuoteRecord>;
}

export const WholesaleView: React.FC<WholesaleViewProps> = ({
  quotes,
  currentUser,
  selectedMandal,
  prefilledInterest = '',
  onSubmitQuote,
}) => {
  const [organizationName, setOrganizationName] = useState(currentUser?.dealershipName || '');
  const [orgType, setOrgType] = useState<WholesaleQuoteRecord['orgType']>('FPO / Cooperative');
  const [contactName, setContactName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [gstNumber, setGstNumber] = useState(currentUser?.gstNumber || '');
  const [mandal, setMandal] = useState(
    selectedMandal === 'All Mandals' ? 'Siddipet Mandal' : selectedMandal
  );
  const [categoryInterest, setCategoryInterest] = useState(
    prefilledInterest || 'Bulk Seeds & Granular Fertilizers'
  );
  const [estimatedOrderValue, setEstimatedOrderValue] = useState('₹1.5 Lakh – ₹5 Lakh');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedQuote, setSubmittedQuote] = useState<WholesaleQuoteRecord | null>(null);

  useEffect(() => {
    if (prefilledInterest) {
      setCategoryInterest(prefilledInterest);
    }
  }, [prefilledInterest]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!organizationName.trim() || !contactName.trim() || phone.replace(/\D/g, '').length < 10) {
      setError('Enter organization name, contact person, and a valid 10-digit phone number.');
      return;
    }
    setSubmitting(true);
    try {
      const record = await onSubmitQuote({
        organizationName: organizationName.trim(),
        orgType,
        contactName: contactName.trim(),
        phone: phone.trim(),
        gstNumber: gstNumber.trim(),
        mandal,
        categoryInterest: categoryInterest.trim(),
        estimatedOrderValue,
        notes: notes.trim(),
      });
      setSubmittedQuote(record);
      setNotes('');
    } catch {
      setError('Could not submit wholesale quote request. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FAF9F5] min-h-[calc(100vh-64px)] py-9">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-8 border-b border-[#E5E3DC]">
          <div className="lg:col-span-7 space-y-4">
            <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#2D5A43]">
              B2B Supply Chain · FPOs &amp; Agri-Retailers
            </span>
            <h1 className="text-[30px] sm:text-[38px] font-bold text-[#143A28] tracking-[-0.025em] leading-[1.15]">
              Wholesale Agri-Inputs &amp; Mandal Distribution
            </h1>
            <p className="text-[15.5px] text-[#45534B] leading-relaxed max-w-2xl">
              Direct manufacturer-rate procurement of certified seeds, FCO fertilizers, crop protection bottles, organic vermicompost, and tractor implements for Farmer Producer Organizations (FPOs), village retailers, and large estates.
            </p>
            <div className="grid grid-cols-3 gap-4 pt-2 max-w-xl">
              <div className="bg-white border border-[#E5E3DC] rounded-[10px] p-3.5">
                <span className="block font-mono text-[20px] font-bold text-[#143A28] tabular-nums">
                  4 Hubs
                </span>
                <span className="text-[12px] text-[#55635B]">Telangana Regional Depots</span>
              </div>
              <div className="bg-white border border-[#E5E3DC] rounded-[10px] p-3.5">
                <span className="block font-mono text-[20px] font-bold text-[#143A28] tabular-nums">
                  Up to 26%
                </span>
                <span className="text-[12px] text-[#55635B]">Direct Wholesale Margin</span>
              </div>
              <div className="bg-white border border-[#E5E3DC] rounded-[10px] p-3.5">
                <span className="block font-mono text-[20px] font-bold text-[#143A28] tabular-nums">
                  48 hrs
                </span>
                <span className="text-[12px] text-[#55635B]">Full-Truck Mandal Dispatch</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-[12px] overflow-hidden border border-[#E5E3DC] bg-white h-72 sm:h-80">
              <ResilientImage
                src={IMG_WHOLESALE}
                alt="Agro Connect wholesale distribution warehouse"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Pricing & MOQ Tiers Matrix */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-[22px] font-bold text-[#143A28] tracking-[-0.015em]">
                Transparent B2B Volume Tiers &amp; Credit Terms
              </h2>
              <p className="text-[13.5px] text-[#55635B]">
                GST-invoiced supply with batch traceability certificates included on every dispatch.
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="bg-[#FAF9F5] border-b border-[#E5E3DC] text-[12px] font-semibold uppercase tracking-[0.06em] text-[#55635B]">
                  <th className="py-3.5 px-5">Partner Tier</th>
                  <th className="py-3.5 px-5">Minimum Order (MOQ)</th>
                  <th className="py-3.5 px-5">Wholesale Margin</th>
                  <th className="py-3.5 px-5">Billing &amp; Credit</th>
                  <th className="py-3.5 px-5">Logistics Coverage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4] text-[13.5px]">
                {WHOLESALE_TIERS.map((row) => (
                  <tr key={row.tier} className="hover:bg-[#FAF9F5]/60">
                    <td className="py-4 px-5 font-bold text-[#143A28]">{row.tier}</td>
                    <td className="py-4 px-5 font-mono text-[#1A241E] tabular-nums">{row.moq}</td>
                    <td className="py-4 px-5 font-mono font-semibold text-[#2D5A43] tabular-nums">
                      {row.discount}
                    </td>
                    <td className="py-4 px-5 text-[#45534B]">{row.credit}</td>
                    <td className="py-4 px-5 text-[#45534B]">{row.logistics}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Request Wholesale Quote Form + Distribution Network Details */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white border border-[#E5E3DC] rounded-[12px] p-6 sm:p-7">
            <div className="mb-5">
              <h2 className="text-[20px] font-bold text-[#143A28]">Request a Wholesale Quote</h2>
              <p className="text-[13.5px] text-[#55635B] mt-0.5">
                Our Telangana B2B desk responds with current stock sheets and landed freight rates within 4 business hours.
              </p>
            </div>

            {submittedQuote ? (
              <div className="py-8 text-center space-y-3.5" data-testid="wholesale-quote-confirmed">
                <CheckCircle2 className="w-11 h-11 text-[#143A28] mx-auto" />
                <h3 className="text-[19px] font-bold text-[#143A28]">
                  Wholesale Quote Request Logged
                </h3>
                <p className="text-[13.5px] text-[#45534B] max-w-md mx-auto">
                  Reference <strong className="font-mono">{submittedQuote.id}</strong> for{' '}
                  <strong>{submittedQuote.organizationName}</strong> ({submittedQuote.categoryInterest})
                  is now <strong>{submittedQuote.status}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedQuote(null)}
                  className="px-4 py-2 rounded-lg border border-[#143A28] text-[#143A28] text-[13px] font-semibold cursor-pointer"
                >
                  Submit Another Bulk Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ws-org" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                      FPO / Shop / Estate Name
                    </label>
                    <input
                      id="ws-org"
                      type="text"
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      placeholder="e.g. Siddipet Rythu Producer Co."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    />
                  </div>

                  <div>
                    <label htmlFor="ws-type" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                      Organization Type
                    </label>
                    <select
                      id="ws-type"
                      value={orgType}
                      onChange={(e) =>
                        setOrgType(e.target.value as WholesaleQuoteRecord['orgType'])
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    >
                      <option value="FPO / Cooperative">FPO / Cooperative</option>
                      <option value="Agri Input Shop">Agri Input Shop</option>
                      <option value="Large Estate / Farm">Large Estate / Farm</option>
                      <option value="District Distributor">District Distributor</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ws-contact" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                      Contact Person
                    </label>
                    <input
                      id="ws-contact"
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="e.g. Srinivas Goud"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    />
                  </div>

                  <div>
                    <label htmlFor="ws-phone" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                      Mobile Number
                    </label>
                    <input
                      id="ws-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98480 55412"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[13.5px]"
                    />
                  </div>

                  <div>
                    <label htmlFor="ws-gst" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                      GSTIN (optional for FPOs in progress)
                    </label>
                    <input
                      id="ws-gst"
                      type="text"
                      value={gstNumber}
                      onChange={(e) => setGstNumber(e.target.value)}
                      placeholder="36AAACA4521K1Z5"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[13.5px] uppercase"
                    />
                  </div>

                  <div>
                    <label htmlFor="ws-mandal" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                      Delivery Mandal / District
                    </label>
                    <select
                      id="ws-mandal"
                      value={mandal}
                      onChange={(e) => setMandal(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    >
                      {MANDALS.map((m) => (
                        <option key={m.id} value={m.name}>
                          {m.name} ({m.district})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ws-cat" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                      Products / Category Needed
                    </label>
                    <input
                      id="ws-cat"
                      type="text"
                      value={categoryInterest}
                      onChange={(e) => setCategoryInterest(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    />
                  </div>

                  <div>
                    <label htmlFor="ws-val" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                      Estimated Order Value
                    </label>
                    <select
                      id="ws-val"
                      value={estimatedOrderValue}
                      onChange={(e) => setEstimatedOrderValue(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    >
                      <option value="₹50,000 – ₹1.5 Lakh">₹50,000 – ₹1.5 Lakh</option>
                      <option value="₹1.5 Lakh – ₹5 Lakh">₹1.5 Lakh – ₹5 Lakh</option>
                      <option value="₹5 Lakh – ₹15 Lakh">₹5 Lakh – ₹15 Lakh</option>
                      <option value="₹15 Lakh+ Seasonal Contract">₹15 Lakh+ Seasonal Contract</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="ws-notes" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                    Quantity &amp; Delivery Window Notes
                  </label>
                  <textarea
                    id="ws-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Mention pack counts, preferred brands, or seasonal delivery dates..."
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
                  data-testid="wholesale-submit-btn"
                  className="px-6 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[14px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Submitting Request...' : 'Request Wholesale Quote'}
                </button>
              </form>
            )}
          </div>

          {/* Right: Coverage & Recent B2B Quotes */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-6 space-y-4">
              <h3 className="text-[16px] font-bold text-[#143A28]">
                Regional Fulfillment Infrastructure
              </h3>
              <ul className="space-y-3.5 text-[13.5px] text-[#45534B]">
                <li className="flex items-start gap-3">
                  <Warehouse className="w-4.5 h-4.5 text-[#2D5A43] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#143A28]">Climate-monitored seed godowns</strong> in Siddipet, Gajwel, Warangal &amp; Karimnagar protecting germination vitality.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <FileSpreadsheet className="w-4.5 h-4.5 text-[#2D5A43] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#143A28]">Compliant GST &amp; FCO invoicing</strong> ready for FPO audits, cooperative subsidies, and district agriculture records.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Truck className="w-4.5 h-4.5 text-[#2D5A43] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#143A28]">Scheduled village milk-run trucks</strong> consolidating multi-brand seed, fertilizer, and implement orders.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Building2 className="w-4.5 h-4.5 text-[#2D5A43] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#143A28]">Dedicated Mandal Account Desk</strong> for seasonal Kharif &amp; Rabi pre-booking locks.
                  </span>
                </li>
              </ul>
            </div>

            {quotes.length > 0 && (
              <div className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
                <div className="px-5 py-3.5 bg-[#FAF9F5] border-b border-[#E5E3DC] text-[13.5px] font-bold text-[#143A28]">
                  Recent Wholesale Quote Requests ({quotes.length})
                </div>
                <div className="divide-y divide-[#EFECE4]">
                  {quotes.slice(0, 4).map((q) => (
                    <div key={q.id} className="p-4 text-[12.5px] space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#143A28]">{q.organizationName}</span>
                        <span className="font-mono text-[11.5px] text-[#2D5A43]">{q.id}</span>
                      </div>
                      <p className="text-[#55635B]">
                        {q.categoryInterest} · {q.estimatedOrderValue}
                      </p>
                      <p className="text-[11.5px] text-[#6B7870]">
                        {q.mandal} · {q.status}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
