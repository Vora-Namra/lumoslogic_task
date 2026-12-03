import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Trash2,
  CreditCard,
  ShieldCheck,
  Loader2,
  MapPin,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { formatINR, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export default function CartPage() {
  const { user } = useAuth();
  const { cart, updateCartQty, removeFromCart, clearCartState } = useStore();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState(
    '221B Tech Park, Indiranagar, Bengaluru, Karnataka 560038'
  );
  const [paying, setPaying] = useState(false);

  async function handleRazorpayCheckout() {
    if (!shippingAddress.trim()) {
      toast.error('Please enter a shipping address');
      return;
    }

    if (typeof window.Razorpay === 'undefined') {
      toast.error('Razorpay checkout SDK failed to load. Please refresh the page.');
      return;
    }

    setPaying(true);
    try {
      const { data } = await api.post('/orders/create-razorpay-order');

      const options = {
        key: data.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: data.amount,
        currency: data.currency,
        name: 'LumosKart',
        description: `Order payment (${cart.itemCount} item${cart.itemCount === 1 ? '' : 's'})`,
        order_id: data.razorpayOrderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: {
          color: '#4f46e5',
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
          },
        },
        handler: async (response) => {
          try {
            await api.post('/orders/verify-payment', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              shippingAddress: shippingAddress.trim(),
            });
            clearCartState();
            toast.success('Payment verified! Order placed successfully.');
            navigate('/orders');
          } catch (verifyErr) {
            toast.error(getErrorMessage(verifyErr, 'Payment verification failed'));
          } finally {
            setPaying(false);
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        toast.error(resp.error?.description || 'Razorpay payment failed');
        setPaying(false);
      });
      rzp.open();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not initiate checkout'));
      setPaying(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2 mb-6">
        <ShoppingBag className="w-6 h-6 text-indigo-600" />
        Shopping Cart
      </h1>

      {cart.items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-800">Your cart is empty</h2>
          <p className="text-sm text-slate-500 mt-1">
            Add products from the store to proceed with Razorpay checkout.
          </p>
          <Link
            to="/"
            className="mt-5 inline-block px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
          >
            Browse Store
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            {cart.items.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4 shadow-xs"
              >
                <Link
                  to={`/products/${item.productId}`}
                  className="w-24 h-24 rounded-xl bg-slate-100 overflow-hidden shrink-0"
                >
                  <img
                    src={item.product.imageUrl}
                    alt={item.product.name}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <Link
                    to={`/products/${item.productId}`}
                    className="font-bold text-slate-900 hover:text-indigo-600 line-clamp-1"
                  >
                    {item.product.name}
                  </Link>
                  <p className="text-xs text-slate-500 mt-0.5">{item.product.category}</p>
                  <div className="mt-1 text-sm font-semibold text-slate-700">
                    {formatINR(item.product.price)} each
                  </div>
                </div>

                <div className="flex items-center gap-4 self-end sm:self-center">
                  <div className="inline-flex items-center border border-slate-300 rounded-xl overflow-hidden">
                    <button
                      onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                      className="px-3 py-1.5 text-slate-700 hover:bg-slate-100 font-bold cursor-pointer"
                    >
                      -
                    </button>
                    <span className="px-3.5 py-1.5 text-sm font-bold text-slate-900">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                      className="px-3 py-1.5 text-slate-700 hover:bg-slate-100 font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <div className="w-24 text-right font-extrabold text-slate-900">
                    {formatINR(item.lineTotal)}
                  </div>

                  <button
                    onClick={() => removeFromCart(item.productId)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs sticky top-24 space-y-5">
              <h2 className="text-lg font-extrabold text-slate-900">Order Summary</h2>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Items ({cart.itemCount})</span>
                  <span>{formatINR(cart.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Shipping</span>
                  <span className="text-emerald-600 font-semibold">FREE</span>
                </div>
                <div className="pt-3 border-t border-slate-200 flex justify-between text-base font-extrabold text-slate-900">
                  <span>Total Payable</span>
                  <span>{formatINR(cart.subtotal)}</span>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1.5">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                  Shipping Address
                </label>
                <textarea
                  rows={3}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Enter delivery address..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                disabled={paying}
                onClick={handleRazorpayCheckout}
                className="w-full py-3.5 px-5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-60 flex items-center justify-center gap-2 transition shadow-sm cursor-pointer"
              >
                {paying ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <CreditCard className="w-5 h-5" />
                )}
                {paying ? 'Processing...' : 'Pay with Razorpay (Test)'}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                HMAC-SHA256 backend signature verification enabled
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
