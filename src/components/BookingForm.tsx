import { useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, CreditCard, Tag, Check, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useCartStore, CartItem } from '@/stores/cartStore';
import { toast } from 'sonner';

interface BookingFormProps {
  isOpen: boolean;
  onClose: () => void;
}

const BookingForm = ({ isOpen, onClose }: BookingFormProps) => {
  const { items, getTotalPrice, clearCart } = useCartStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    remarks: '',
  });

  const subtotal = getTotalPrice();
  const discount = appliedCoupon ? (subtotal * appliedCoupon.discount) / 100 : 0;
  const total = subtotal - discount;

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    
    setApplyingCoupon(true);
    try {
      const { data, error } = await supabase
        .from('coupon_codes')
        .select('*')
        .eq('code', couponCode.toUpperCase())
        .eq('is_active', true)
        .maybeSingle();

      if (error || !data) {
        toast.error('Invalid or expired coupon code');
        return;
      }

      if (data.usage_limit && data.used_count && data.used_count >= data.usage_limit) {
        toast.error('This coupon has reached its usage limit');
        return;
      }

      if (data.expires_at && new Date(data.expires_at) < new Date()) {
        toast.error('This coupon has expired');
        return;
      }

      setAppliedCoupon({ code: data.code, discount: data.discount_percent });
      toast.success(`Coupon applied! ${data.discount_percent}% off`);
      setCouponCode('');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.phone || !formData.email || !formData.address) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (items.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    setIsSubmitting(true);

    try {
      // Create booking for each item
      const bookings = items.map((item: CartItem) => ({
        product_id: item.product.id,
        product_name: item.product.name,
        product_price: item.product.price,
        quantity: item.quantity,
        size: item.size,
        customer_name: formData.name,
        customer_phone: formData.phone,
        customer_email: formData.email,
        customer_address: formData.address,
        remarks: formData.remarks || null,
        coupon_code: appliedCoupon?.code || null,
        discount_percent: appliedCoupon?.discount || 0,
        total_amount: (item.product.price * item.quantity * (1 - (appliedCoupon?.discount || 0) / 100)),
        status: 'pending',
      }));

      const { error } = await supabase.from('bookings').insert(bookings);

      if (error) throw error;

      // Update coupon usage if applied
      if (appliedCoupon) {
        await supabase.from('coupon_codes').update({ used_count: 1 }).eq('code', appliedCoupon.code);
      }

      toast.success('Booking confirmed! Redirecting to payment...');
      clearCart();
      onClose();
      
      // Here you would redirect to payment gateway
      // For now, just show success
      setTimeout(() => {
        toast.success('Thank you for your order! We will contact you shortly.');
      }, 1000);

    } catch (error) {
      console.error('Booking error:', error);
      toast.error('Failed to create booking. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-background/80 backdrop-blur-sm z-[70] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-strong rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-display font-bold">Complete Your Order</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Order Summary */}
        <div className="glass p-4 rounded-xl mb-6">
          <h3 className="font-medium mb-3">Order Summary</h3>
          <div className="space-y-2 text-sm">
            {items.map((item, index) => (
              <div key={index} className="flex justify-between">
                <span>{item.product.name} ({item.size}) x{item.quantity}</span>
                <span>₹{(item.product.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
            <div className="border-t border-border pt-2 mt-2">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-green-500">
                  <span>Discount ({appliedCoupon.discount}%)</span>
                  <span>-₹{discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-lg pt-2">
                <span>Total</span>
                <span>₹{total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Coupon */}
        {!appliedCoupon ? (
          <div className="flex gap-2 mb-6">
            <div className="flex-1 relative">
              <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <input
                type="text"
                placeholder="Enter coupon code"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                className="w-full glass pl-10 pr-4 py-3 rounded-lg text-sm"
              />
            </div>
            <button
              onClick={applyCoupon}
              disabled={applyingCoupon}
              className="glass px-4 py-3 rounded-lg hover:bg-muted transition-colors text-sm font-medium"
            >
              {applyingCoupon ? <Loader2 size={16} className="animate-spin" /> : 'Apply'}
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between glass p-3 rounded-lg bg-green-500/10 mb-6">
            <div className="flex items-center gap-2">
              <Check size={16} className="text-green-500" />
              <span className="text-sm font-medium">{appliedCoupon.code}</span>
              <span className="text-xs bg-green-500/20 text-green-500 px-2 py-0.5 rounded-full">
                -{appliedCoupon.discount}%
              </span>
            </div>
            <button onClick={() => setAppliedCoupon(null)}>
              <X size={16} />
            </button>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Full Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Your full name"
              className="w-full px-4 py-3 glass rounded-xl"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Phone Number *</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="Your phone number"
              className="w-full px-4 py-3 glass rounded-xl"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Email *</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="your@email.com"
              className="w-full px-4 py-3 glass rounded-xl"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Delivery Address *</label>
            <textarea
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Full delivery address"
              rows={3}
              className="w-full px-4 py-3 glass rounded-xl resize-none"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Remarks (Optional)</label>
            <textarea
              value={formData.remarks}
              onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
              placeholder="Any special instructions..."
              rows={2}
              className="w-full px-4 py-3 glass rounded-xl resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full glass-btn-primary py-4 flex items-center justify-center gap-2 text-lg"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <CreditCard size={20} />
                Proceed to Payment - ₹{total.toFixed(2)}
              </>
            )}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
};

export default BookingForm;
