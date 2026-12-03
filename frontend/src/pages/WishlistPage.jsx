import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { formatINR } from '../api/client';
import { useStore } from '../context/StoreContext';

export default function WishlistPage() {
  const { wishlist, toggleWishlist, addToCart } = useStore();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Heart className="w-6 h-6 text-rose-500 fill-rose-500" />
            My Wishlist
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {wishlist.count} saved item{wishlist.count === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {wishlist.items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Heart className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-800">Your wishlist is empty</h2>
          <p className="text-sm text-slate-500 mt-1">
            Tap the heart icon on any product to save it for later.
          </p>
          <Link
            to="/"
            className="mt-5 inline-block px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
          >
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {wishlist.items.map(({ id, product }) => (
            <div
              key={id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col"
            >
              <Link to={`/products/${product.id}`} className="aspect-[4/3] bg-slate-100 block">
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </Link>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-semibold text-indigo-600">{product.category}</span>
                  <Link to={`/products/${product.id}`}>
                    <h3 className="font-bold text-slate-900 mt-0.5 hover:text-indigo-600">
                      {product.name}
                    </h3>
                  </Link>
                  <div className="mt-2 text-lg font-extrabold text-slate-900">
                    {formatINR(product.price)}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex gap-2">
                  <button
                    disabled={product.stock <= 0}
                    onClick={() => addToCart(product.id, 1)}
                    className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    {product.stock <= 0 ? 'Out of Stock' : 'Move to Cart'}
                  </button>
                  <button
                    onClick={() => toggleWishlist(product.id)}
                    className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Remove from wishlist"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
