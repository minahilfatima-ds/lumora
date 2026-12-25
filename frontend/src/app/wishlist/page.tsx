'use client';
import Link from 'next/link';
import { useShop } from '@/store/shop';
import { ProductGrid } from '@/components/product-card';

export default function Wishlist() {
  const { user, ready, wishlist } = useShop();
  return (
    <div className="wrap py-10">
      <h1 className="mb-8 text-5xl">Wishlist</h1>
      {!ready ? <p>Loading…</p> : !user ? <><p>Sign in to save the pieces you love.</p><Link href="/login?next=/wishlist" className="btn mt-6">Sign in</Link></>
        : wishlist.length ? <ProductGrid items={wishlist} /> : <><p>Nothing saved yet.</p><Link href="/shop" className="btn mt-6">Browse the shop</Link></>}
    </div>
  );
}
