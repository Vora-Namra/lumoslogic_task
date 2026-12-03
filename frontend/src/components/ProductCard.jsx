import { Heart, ShoppingCart, PackageCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatINR } from '../api/client';
import { useStore } from '../context/StoreContext';

export default function ProductCard({ product }) {
  const { wishlistIds, toggleWishlist, addToCart } = useStore();
  const isWishlisted = wishlistIds.has(product.id);
  const outOfStock = product.stock <= 0;

  return (
    <div className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col">
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        <Link to={`/products/${product.id}`} className="block w-full h-full">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
            loading="lazy"
          />
        </Link>

        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/90 backdrop-blur text-slate-800 shadow-xs">
          {product.category}
        </span>

        <button
          onClick={() => toggleWishlist(product.id)}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur transition cursor-pointer shadow-xs ${
            isWishlisted
              ? 'bg-rose-500 text-white'
              : 'bg-white/90 text-slate-600 hover:text-rose-500'
          }`}
          title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        {outOfStock && (
          <div className="absolute inset-x-0 bottom-0 bg-slate-900/75 text-white text-center text-xs font-semibold py-1.5">
            Out of Stock
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <Link to={`/products/${product.id}`} className="block">
          <h3 className="font-bold text-slate-900 line-clamp-1 group-hover:text-indigo-600 transition">
            {product.name}
          </h3>
        </Link>
        <p className="mt-1 text-xs text-slate-500 line-clamp-2 flex-1">
          {product.description}
        </p>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span className="truncate">By {product.seller?.name || 'Verified Seller'}</span>
          <span className="flex items-center gap-1 font-medium text-slate-600">
            <PackageCheck className="w-3.5 h-3.5 text-emerald-600" />
            {product.stock} left
          </span>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <span className="text-lg font-extrabold text-slate-900">
            {formatINR(product.price)}
          </span>
          <button
            disabled={outOfStock}
            onClick={() => addToCart(product.id, 1)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              outOfStock
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            {outOfStock ? 'Sold Out' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </div>
  );
}
