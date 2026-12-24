import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type { AgriOrderRecord, CartItem, UserProfile } from '../types/agro';
import { calculateCartSummary, formatINR } from '../utils/agroLogic';
import { MANDALS } from '../data/seedData';
import { ResilientImage } from './AgroLogo';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  currentUser: UserProfile | null;
  selectedMandal: string;
  onClose: () => void;
  onUpdateQty: (productId: string, nextQty: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onPlaceOrder: (payload: {
    customerName: string;
    phone: string;
    village: string;
    mandal: string;
    paymentMethod: 'cod' | 'upi' | 'card';
    items: { productId: string; name: string; packSize: string; quantity: number; unitPrice: number }[];
    total: number;
  }) => Promise<AgriOrderRecord>;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  currentUser,
  selectedMandal,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onPlaceOrder,
}) => {
  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [village, setVillage] = useState(currentUser?.village || 'Chinnakodur');
  const [mandal, setMandal] = useState(
    selectedMandal === 'All Mandals' ? 'Siddipet Mandal' : selectedMandal
  );
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'upi' | 'card'>('upi');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<AgriOrderRecord | null>(null);

  useEffect(() => {
    if (open) {
      if (currentUser) {
        setCustomerName((prev) => prev || currentUser.name);
        setPhone((prev) => prev || currentUser.phone);
        setVillage((prev) => prev || currentUser.village);
      }
      if (selectedMandal !== 'All Mandals') {
        setMandal(selectedMandal);
      }
    }
  }, [open, currentUser, selectedMandal]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const summary = calculateCartSummary(items);
  const freeProgressPct = Math.min(
    100,
    Math.round((summary.subtotal / summary.freeDeliveryThreshold) * 100)
  );

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!customerName.trim() || phone.replace(/\D/g, '').length < 10 || !village.trim()) {
      setError('Enter recipient name, 10-digit mobile number, and village for dispatch.');
      return;
    }
    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        village: village.trim(),
        mandal,
        paymentMethod,
        items: items.map((entry) => ({
          productId: entry.product.id,
          name: entry.product.name,
          packSize: entry.product.packSize,
          quantity: entry.quantity,
          unitPrice: entry.product.price,
        })),
        total: summary.total,
      });
      setConfirmedOrder(order);
      onClearCart();
    } catch {
      setError('Could not submit order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#143A28]/35"
      role="dialog"
      aria-modal="true"
      aria-label="Agri-Input Shopping Cart"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative w-full max-w-md bg-white h-full flex flex-col border-l border-[#E5E3DC]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E5E3DC] bg-[#FAF9F5] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4.5 h-4.5 text-[#143A28]" />
            <h2 className="text-[16px] font-bold text-[#143A28]">
              Agri-Input Cart ({summary.itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            aria-label="Close cart"
            className="w-8 h-8 rounded-lg border border-[#E5E3DC] bg-white text-[#143A28] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {confirmedOrder ? (
            <div className="py-8 text-center space-y-4" data-testid="cart-order-confirmed">
              <CheckCircle2 className="w-12 h-12 text-[#143A28] mx-auto" />
              <h3 className="text-[20px] font-bold text-[#143A28]">
                Order Confirmed
              </h3>
              <p className="text-[13.5px] text-[#45534B] leading-relaxed">
                Order <strong className="font-mono">{confirmedOrder.id}</strong> for{' '}
                <strong className="font-mono">{formatINR(confirmedOrder.total)}</strong> is{' '}
                <strong className="text-[#143A28]">{confirmedOrder.status}</strong>. Dispatch
                scheduled to {confirmedOrder.village}, {confirmedOrder.mandal}.
              </p>
              <div className="p-3.5 rounded-lg bg-[#FAF9F5] border border-[#E5E3DC] text-left text-[12.5px] space-y-1.5">
                {confirmedOrder.items.map((it) => (
                  <div key={it.productId} className="flex justify-between gap-2">
                    <span className="text-[#2B3A32] truncate">
                      {it.quantity} × {it.name} ({it.packSize})
                    </span>
                    <span className="font-mono font-semibold text-[#143A28] shrink-0">
                      {formatINR(it.unitPrice * it.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="w-full py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13.5px] font-semibold cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-14 text-center space-y-2.5">
              <ShoppingBag className="w-10 h-10 text-[#9AA69F] mx-auto" />
              <p className="text-[15px] font-semibold text-[#143A28]">Your cart is empty</p>
              <p className="text-[13px] text-[#55635B] max-w-xs mx-auto">
                Add certified seeds, fertilizers, crop protection, or organic inputs to arrange village dispatch.
              </p>
            </div>
          ) : (
            <>
              {/* Free Rural Delivery Progress */}
              <div className="p-3.5 rounded-lg bg-[#FAF9F5] border border-[#E5E3DC] space-y-2">
                <div className="flex items-center gap-2 text-[12.5px] text-[#143A28] font-medium">
                  <Truck className="w-4 h-4 text-[#2D5A43] shrink-0" />
                  {summary.amountToFreeDelivery === 0 ? (
                    <span>Unlocked free doorstep village delivery!</span>
                  ) : (
                    <span>
                      Add <strong className="font-mono">{formatINR(summary.amountToFreeDelivery)}</strong> more for free rural delivery
                    </span>
                  )}
                </div>
                <div className="h-1.5 bg-[#E5E3DC] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#143A28] transition-all"
                    style={{ width: `${freeProgressPct}%` }}
                  />
                </div>
              </div>

              {/* Cart Items */}
              <div className="divide-y divide-[#EFECE4] border border-[#E5E3DC] rounded-[12px] bg-white">
                {items.map(({ product, quantity }) => (
                  <div key={product.id} className="p-3.5 flex gap-3">
                    <div className="w-16 h-16 rounded-lg overflow-hidden border border-[#E5E3DC] bg-[#FAF9F5] shrink-0">
                      <ResilientImage
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[13px] font-semibold text-[#143A28] leading-snug">
                          {product.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          aria-label={`Remove ${product.name}`}
                          className="text-[#7A8780] hover:text-[#9B2C2C] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-[11.5px] text-[#55635B] mt-0.5">
                        {product.packSize} · {formatINR(product.price)} each
                      </p>
                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#E5E3DC] rounded-md bg-[#FAF9F5]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, quantity - 1)}
                            aria-label="Decrease quantity"
                            className="w-7 h-7 flex items-center justify-center text-[#143A28] hover:bg-white cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-8 text-center font-mono text-[12.5px] font-semibold tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, quantity + 1)}
                            aria-label="Increase quantity"
                            className="w-7 h-7 flex items-center justify-center text-[#143A28] hover:bg-white cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="font-mono text-[13.5px] font-bold text-[#143A28] tabular-nums">
                          {formatINR(product.price * quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery & Payment Form */}
              <form id="cart-checkout-form" onSubmit={handleCheckout} className="space-y-3.5">
                <h3 className="text-[13px] font-bold uppercase tracking-[0.06em] text-[#55635B]">
                  Village Delivery Details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Farmer / Buyer Full Name"
                    aria-label="Recipient name"
                    className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px] focus:outline-none focus:border-[#143A28]"
                  />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit Mobile Number"
                    aria-label="Mobile number"
                    className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[13px] focus:outline-none focus:border-[#143A28]"
                  />
                  <input
                    type="text"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder="Village Name"
                    aria-label="Village name"
                    className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px] focus:outline-none focus:border-[#143A28]"
                  />
                  <select
                    value={mandal}
                    onChange={(e) => setMandal(e.target.value)}
                    aria-label="Delivery Mandal"
                    className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px] focus:outline-none focus:border-[#143A28]"
                  >
                    {MANDALS.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-[12px] font-semibold text-[#143A28] mb-1.5">
                    Payment Method
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['upi', 'UPI'],
                        ['cod', 'Cash on Delivery'],
                        ['card', 'Card'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPaymentMethod(id)}
                        className={`py-2 px-2 rounded-lg border text-[12px] font-semibold cursor-pointer ${
                          paymentMethod === id
                            ? 'bg-[#143A28] text-white border-[#143A28]'
                            : 'bg-white text-[#2B3A32] border-[#E5E3DC] hover:bg-[#FAF9F5]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {error && (
                  <p role="alert" className="text-[12.5px] text-[#9B2C2C] bg-[#FDF2F2] border border-[#F5C6C6] rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}
              </form>
            </>
          )}
        </div>

        {/* Sticky Order Totals Footer */}
        {items.length > 0 && !confirmedOrder && (
          <div className="p-5 border-t border-[#E5E3DC] bg-[#FAF9F5] space-y-3">
            <div className="space-y-1 text-[13px]">
              <div className="flex justify-between text-[#45534B]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(summary.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#45534B]">
                <span>Mandal Dispatch Fee</span>
                <span className="font-mono tabular-nums">
                  {summary.deliveryFee === 0 ? 'Free' : formatINR(summary.deliveryFee)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#E5E3DC] flex justify-between text-[15px] font-bold text-[#143A28]">
                <span>Total Payable</span>
                <span className="font-mono tabular-nums" data-testid="cart-total-amount">
                  {formatINR(summary.total)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              form="cart-checkout-form"
              disabled={submitting}
              data-testid="cart-place-order-btn"
              className="w-full py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[14px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Confirming Order...' : `Place Order · ${formatINR(summary.total)}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
