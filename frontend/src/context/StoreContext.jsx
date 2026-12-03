import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from './AuthContext';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [], itemCount: 0, subtotal: 0 });
  const [wishlist, setWishlist] = useState({ items: [], count: 0 });

  const refreshStore = useCallback(async () => {
    if (!user) {
      setCart({ items: [], itemCount: 0, subtotal: 0 });
      setWishlist({ items: [], count: 0 });
      return;
    }
    try {
      const [cartRes, wishRes] = await Promise.all([api.get('/cart'), api.get('/wishlist')]);
      setCart({
        items: cartRes.data.items,
        itemCount: cartRes.data.itemCount,
        subtotal: cartRes.data.subtotal,
      });
      setWishlist({
        items: wishRes.data.items,
        count: wishRes.data.count,
      });
    } catch {
      // Ignore silent background sync errors
    }
  }, [user]);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  const wishlistIds = useMemo(
    () => new Set(wishlist.items.map((item) => item.productId)),
    [wishlist.items]
  );

  async function addToCart(productId, quantity = 1) {
    if (!user) {
      toast.error('Please login to add items to your cart');
      return false;
    }
    try {
      const { data } = await api.post('/cart', { productId, quantity });
      setCart({ items: data.items, itemCount: data.itemCount, subtotal: data.subtotal });
      toast.success('Added to cart');
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not add to cart'));
      return false;
    }
  }

  async function updateCartQty(productId, quantity) {
    try {
      const { data } = await api.patch(`/cart/${productId}`, { quantity });
      setCart({ items: data.items, itemCount: data.itemCount, subtotal: data.subtotal });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update cart'));
    }
  }

  async function removeFromCart(productId) {
    try {
      const { data } = await api.delete(`/cart/${productId}`);
      setCart({ items: data.items, itemCount: data.itemCount, subtotal: data.subtotal });
      toast.success('Removed from cart');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not remove item'));
    }
  }

  function clearCartState() {
    setCart({ items: [], itemCount: 0, subtotal: 0 });
  }

  async function toggleWishlist(productId) {
    if (!user) {
      toast.error('Please login to save items to your wishlist');
      return;
    }
    try {
      const isWishlisted = wishlistIds.has(productId);
      const { data } = isWishlisted
        ? await api.delete(`/wishlist/${productId}`)
        : await api.post(`/wishlist/${productId}`);
      setWishlist({ items: data.items, count: data.count });
      toast.success(isWishlisted ? 'Removed from wishlist' : 'Saved to wishlist');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update wishlist'));
    }
  }

  return (
    <StoreContext.Provider
      value={{
        cart,
        wishlist,
        wishlistIds,
        refreshStore,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCartState,
        toggleWishlist,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
