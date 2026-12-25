'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useShop } from '@/store/shop';

const links = [['Shop all', '/shop'], ['New arrivals', '/categories/new-arrivals'], ['Women', '/categories/women'], ['Men', '/categories/men'], ['Accessories', '/categories/accessories'], ['Lifestyle', '/categories/lifestyle'], ['Sale', '/categories/sale']];
const icon = 'relative grid size-11 place-items-center';

export function Header() {
  const { load, user, cart, wishlist } = useShop();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const path = usePathname();
  useEffect(() => { load(); }, [load]);
  useEffect(() => setOpen(false), [path]);
  const badge = (n: number) => n > 0 && <span className="absolute right-0.5 top-0.5 grid size-4 place-items-center rounded-full bg-ink text-[10px] text-white">{n}</span>;
  const search = (
    <form role="search" className="flex items-center border-b border-line" onSubmit={(e) => { e.preventDefault(); const q = String(new FormData(e.currentTarget).get('q')); setOpen(false); router.push(`/shop?search=${encodeURIComponent(q)}`); }}>
      <Search className="size-4 text-soft" aria-hidden />
      <input name="q" type="search" aria-label="Search products" placeholder="Search" className="min-h-11 w-full min-w-0 bg-transparent px-2 text-base outline-none" />
    </form>
  );
  return (
    <>
      <p className="bg-ink px-4 py-2 text-center text-xs tracking-wide text-white">Free standard shipping over PKR 10,000 · Use WELCOME10 for 10% off</p>
      <header className="sticky top-0 z-30 border-b border-line bg-paper">
        <div className="wrap flex h-18 items-center gap-2">
          <button className={`${icon} -ml-2 lg:hidden`} onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">{open ? <X /> : <Menu />}</button>
          <Link href="/" className="font-serif text-2xl font-semibold tracking-[0.3em] sm:text-3xl">LUMORA</Link>
          <div className="mx-auto hidden w-64 md:block">{search}</div>
          <div className="ml-auto flex md:ml-0">
            <Link href={user ? '/account' : '/login'} className={icon} aria-label="Account"><User className="size-5" /></Link>
            <Link href="/wishlist" className={icon} aria-label={`Wishlist, ${wishlist.length} items`}><Heart className="size-5" />{badge(wishlist.length)}</Link>
            <Link href="/cart" className={icon} aria-label={`Bag, ${cart.length} items`}><ShoppingBag className="size-5" />{badge(cart.reduce((s, l) => s + l.quantity, 0))}</Link>
          </div>
        </div>
        <nav aria-label="Main" className="wrap hidden justify-center gap-8 pb-3 text-xs font-medium uppercase tracking-[0.16em] lg:flex">
          {links.map(([label, href]) => <Link key={href} href={href} className="hover:text-gold">{label}</Link>)}
        </nav>
        {open && (
          <nav aria-label="Mobile" className="wrap max-h-[70vh] overflow-y-auto border-t border-line py-3 lg:hidden">
            {search}
            {links.map(([label, href]) => <Link key={href} href={href} className="block py-3 text-sm uppercase tracking-widest">{label}</Link>)}
          </nav>
        )}
      </header>
    </>
  );
}
