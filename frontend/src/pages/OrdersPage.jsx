import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, CheckCircle2, Clock, Truck, XCircle, MapPin } from 'lucide-react';
import api, { formatINR } from '../api/client';

const STATUS_BADGE = {
  PENDING: { label: 'Pending', cls: 'bg-slate-100 text-slate-700', Icon: Clock },
  PROCESSING: { label: 'Processing', cls: 'bg-indigo-50 text-indigo-700', Icon: Clock },
  SHIPPED: { label: 'Shipped', cls: 'bg-amber-50 text-amber-700', Icon: Truck },
  DELIVERED: { label: 'Delivered', cls: 'bg-emerald-50 text-emerald-700', Icon: CheckCircle2 },
  CANCELLED: { label: 'Cancelled', cls: 'bg-rose-50 text-rose-700', Icon: XCircle },
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders/my')
      .then((res) => setOrders(res.data.orders || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Package className="w-6 h-6 text-indigo-600" />
          My Order History
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Track your verified Razorpay purchases and delivery status
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Package className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-800">No orders placed yet</h2>
          <p className="text-sm text-slate-500 mt-1">
            Once you complete checkout, your order details will appear here.
          </p>
          <Link
            to="/"
            className="mt-5 inline-block px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const badge = STATUS_BADGE[order.status] || STATUS_BADGE.PROCESSING;
            const StatusIcon = badge.Icon;

            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs"
              >
                <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <div>
                      <span className="text-slate-500 block">Order ID</span>
                      <span className="font-mono font-bold text-slate-800">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Placed On</span>
                      <span className="font-semibold text-slate-800">
                        {new Date(order.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Payment ID</span>
                      <span className="font-mono text-slate-700">
                        {order.razorpayPaymentId || 'N/A'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${badge.cls}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5" />
                      {badge.label}
                    </span>
                    <span className="text-base font-extrabold text-slate-900">
                      {formatINR(order.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 last:border-0"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          className="w-14 h-14 rounded-xl object-cover bg-slate-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-slate-900 truncate">
                            {item.productName}
                          </div>
                          <div className="text-xs text-slate-500">
                            Qty: {item.quantity} × {formatINR(item.priceAtPurchase)}
                          </div>
                        </div>
                      </div>
                      <div className="text-sm font-bold text-slate-900 shrink-0">
                        {formatINR(item.priceAtPurchase * item.quantity)}
                      </div>
                    </div>
                  ))}

                  <div className="pt-2 flex items-start gap-2 text-xs text-slate-600">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Shipping to:</strong> {order.shippingAddress}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
