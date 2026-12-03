import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Heart, ShoppingCart, PackageCheck, UserCheck } from 'lucide-react';
import api, { formatINR } from '../api/client';
import { useStore } from '../context/StoreContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { wishlistIds, toggleWishlist, addToCart } = useStore();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/products/${id}`)
      .then((res) => {
        if (active) setProduct(res.data.product);
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-slate-900">Product not found</h2>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-2 text-indigo-600 font-semibold hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Store
        </Link>
      </div>
    );
  }

  const isWishlisted = wishlistIds.has(product.id);
  const outOfStock = product.stock <= 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600 mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Products
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs grid grid-cols-1 md:grid-cols-2">
        <div className="aspect-square bg-slate-100">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-10 flex flex-col justify-between">
          <div>
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
              {product.category}
            </span>
            <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-slate-900">
              {product.name}
            </h1>
            <div className="mt-3 flex items-center gap-4 text-sm text-slate-600">
              <span className="flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-indigo-500" />
                Sold by <strong className="text-slate-800">{product.seller?.name}</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <PackageCheck className="w-4 h-4 text-emerald-600" />
                {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
              </span>
            </div>

            <div className="mt-6 text-3xl font-extrabold text-slate-900">
              {formatINR(product.price)}
            </div>

            <p className="mt-5 text-slate-600 text-sm leading-relaxed">
              {product.description}
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200 space-y-4">
            {!outOfStock && (
              <div className="flex items-center gap-4">
                <span className="text-sm font-semibold text-slate-700">Quantity:</span>
                <div className="inline-flex items-center border border-slate-300 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="px-3.5 py-2 text-slate-700 hover:bg-slate-100 font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="px-4 py-2 text-sm font-bold text-slate-900">{qty}</span>
                  <button
                    onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                    className="px-3.5 py-2 text-slate-700 hover:bg-slate-100 font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button
                disabled={outOfStock}
                onClick={() => addToCart(product.id, qty)}
                className="flex-1 py-3.5 px-6 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <ShoppingCart className="w-5 h-5" />
                {outOfStock ? 'Out of Stock' : 'Add to Cart'}
              </button>

              <button
                onClick={() => toggleWishlist(product.id)}
                className={`px-4 py-3.5 rounded-xl border font-semibold flex items-center justify-center transition cursor-pointer ${
                  isWishlisted
                    ? 'border-rose-300 bg-rose-50 text-rose-600'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
                title="Toggle Wishlist"
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
