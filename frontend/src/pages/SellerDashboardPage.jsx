import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Package, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { formatINR, getErrorMessage } from '../api/client';
import ProductFormModal from '../components/ProductFormModal';

export default function SellerDashboardPage() {
  const [tab, setTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [sellerOrders, setSellerOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, ordRes] = await Promise.all([
        api.get('/products/my'),
        api.get('/orders/seller'),
      ]);
      setProducts(prodRes.data.products || []);
      setSellerOrders(ordRes.data.orders || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load seller data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreateModal() {
    setEditingProduct(null);
    setModalOpen(true);
  }

  function openEditModal(product) {
    setEditingProduct(product);
    setModalOpen(true);
  }

  async function handleDelete(product) {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    try {
      await api.delete(`/products/${product.id}`);
      toast.success('Product deleted');
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete product'));
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Seller Studio</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your own product catalog and track orders containing your products
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 flex items-center gap-2 shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setTab('products')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer transition ${
            tab === 'products'
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          My Products ({products.length})
        </button>
        <button
          onClick={() => setTab('orders')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer transition ${
            tab === 'orders'
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Package className="w-4 h-4" />
          Orders for My Products ({sellerOrders.length})
        </button>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        </div>
      ) : tab === 'products' ? (
        products.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <p className="text-lg font-bold text-slate-800">You haven&apos;t listed any products yet</p>
            <p className="text-sm text-slate-500 mt-1">
              Click &quot;Add Product&quot; to upload an image to Cloudinary and publish a listing.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Product</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Price</th>
                    <th className="px-5 py-3.5">Stock</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-12 h-12 rounded-xl object-cover bg-slate-100"
                          />
                          <div>
                            <div className="font-bold text-slate-900">{product.name}</div>
                            <div className="text-xs text-slate-500 line-clamp-1 max-w-xs">
                              {product.description}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                          {product.category}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {formatINR(product.price)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`font-semibold ${
                            product.stock > 0 ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {product.stock}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => openEditModal(product)}
                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                            title="Edit product"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(product)}
                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Delete product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : sellerOrders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <p className="text-lg font-bold text-slate-800">No orders for your products yet</p>
          <p className="text-sm text-slate-500 mt-1">
            When customers purchase your products, those order items will show up here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sellerOrders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="text-xs space-y-0.5">
                  <div className="font-mono font-bold text-slate-800">
                    Order #{order.id.slice(0, 8).toUpperCase()}
                  </div>
                  <div className="text-slate-500">
                    Buyer: <strong>{order.user?.name}</strong> ({order.user?.email})
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                    {order.status}
                  </span>
                  <span className="font-extrabold text-slate-900">
                    Your Share: {formatINR(order.sellerSubtotal)}
                  </span>
                </div>
              </div>

              {order.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <img
                      src={item.productImage}
                      alt={item.productName}
                      className="w-10 h-10 rounded-lg object-cover bg-slate-100"
                    />
                    <div>
                      <div className="font-semibold text-slate-900">{item.productName}</div>
                      <div className="text-xs text-slate-500">
                        Qty: {item.quantity} × {formatINR(item.priceAtPurchase)}
                      </div>
                    </div>
                  </div>
                  <div className="font-bold text-slate-800">
                    {formatINR(item.priceAtPurchase * item.quantity)}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      <ProductFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={loadData}
        editingProduct={editingProduct}
      />
    </div>
  );
}
