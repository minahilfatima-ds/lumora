'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api } from '@/lib/api';
import type { CartLine, Product, User } from '@/types';

type Key = Pick<CartLine, 'productId' | 'size' | 'color'>;
const same = (a: Key, b: Key) => a.productId === b.productId && a.size === b.size && a.color === b.color;
const body = (l: CartLine) => ({ productId: l.productId, size: l.size, color: l.color, quantity: l.quantity });

type State = {
  user: User | null; ready: boolean; cart: CartLine[]; wishlist: Product[]; toast: string;
  say: (message: string) => void;
  load: () => Promise<void>;
  signedIn: (user: User) => Promise<void>;
  logout: () => Promise<void>;
  add: (line: CartLine) => Promise<void>;
  setQty: (line: CartLine, quantity: number) => Promise<void>;
  remove: (line: CartLine) => Promise<void>;
  toggleWish: (product: Product) => Promise<boolean>;
};

let timer: ReturnType<typeof setTimeout>;

/** Guests keep their bag in this browser; signed-in shoppers keep it in the database. */
export const useShop = create<State>()(persist((set, get) => {
  const fetchAccount = async () => {
    const [cart, wish] = await Promise.all([api('/cart'), api('/wishlist')]);
    set({ cart: cart.items, wishlist: wish.items });
  };
  return {
    user: null, ready: false, cart: [], wishlist: [], toast: '',
    say: (toast) => { clearTimeout(timer); set({ toast }); timer = setTimeout(() => set({ toast: '' }), 3500); },
    load: async () => {
      try {
        const { user } = await api('/auth/me');
        set({ user });
        await fetchAccount();
      } catch (e: any) {
        // An expired session must not leave the previous shopper's bag on screen.
        if (e.status === 401 && get().user) set({ user: null, cart: [], wishlist: [] });
      }
      set({ ready: true });
    },
    signedIn: async (user) => {
      const guest = get().user ? [] : get().cart;
      set({ user, ready: true });
      for (const l of guest) await api('/cart/items', 'POST', body(l)).catch(() => {});
      await fetchAccount();
    },
    logout: async () => { await api('/auth/logout', 'POST'); set({ user: null, cart: [], wishlist: [] }); },
    add: async (line) => {
      if (get().user) set({ cart: (await api('/cart/items', 'POST', body(line))).items });
      else {
        const found = get().cart.find((l) => same(l, line));
        const quantity = (found?.quantity ?? 0) + line.quantity;
        if (quantity > Math.min(10, line.stock)) throw new Error('You already have the maximum available in your bag');
        set({ cart: found ? get().cart.map((l) => (same(l, line) ? { ...l, quantity } : l)) : [...get().cart, line] });
      }
      get().say(`${line.name} added to your bag`);
    },
    setQty: async (line, quantity) => {
      if (get().user) set({ cart: (await api('/cart/items', 'PUT', body({ ...line, quantity }))).items });
      else set({ cart: get().cart.map((l) => (same(l, line) ? { ...l, quantity } : l)) });
    },
    remove: async (line) => {
      if (get().user) set({ cart: (await api('/cart/items', 'DELETE', { productId: line.productId, size: line.size, color: line.color })).items });
      else set({ cart: get().cart.filter((l) => !same(l, line)) });
    },
    toggleWish: async (product) => {
      if (!get().user) return false;
      const has = get().wishlist.some((p) => p._id === product._id);
      set({ wishlist: (await api(`/wishlist/${product._id}`, has ? 'DELETE' : 'POST')).items });
      get().say(has ? 'Removed from wishlist' : 'Saved to wishlist');
      return true;
    },
  };
}, { name: 'lumora', partialize: (s) => ({ cart: s.cart, user: s.user }) }));
