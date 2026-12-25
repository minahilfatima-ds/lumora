'use client';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useShop } from '@/store/shop';

export function Footer() {
  const say = useShop((s) => s.say);
  const toast = useShop((s) => s.toast);
  return (
    <>
      <footer className="mt-24 border-t border-line bg-sand">
        <div className="wrap grid gap-10 py-14 md:grid-cols-4">
          <div className="md:col-span-2">
            <h2 className="text-3xl">Letters from the studio</h2>
            <p className="mt-2 text-sm text-soft">New pieces and quiet offers, now and then.</p>
            <form className="mt-5 flex max-w-md" onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              try { say((await api('/newsletter', 'POST', { email: new FormData(form).get('email') })).message); form.reset(); }
              catch (err: any) { say(err.message); }
            }}>
              <input name="email" type="email" required aria-label="Email address" placeholder="Email address" className="field" />
              <button className="btn">Join</button>
            </form>
          </div>
          {[['Shop', [['All products', '/shop'], ['Women', '/categories/women'], ['Men', '/categories/men'], ['Sale', '/categories/sale']]], ['Account', [['Sign in', '/login'], ['My orders', '/account'], ['Wishlist', '/wishlist'], ['Bag', '/cart']]]].map(([title, items]) => (
            <div key={title as string}>
              <h3 className="text-xl">{title as string}</h3>
              <ul className="mt-3 space-y-2 text-sm text-soft">{(items as string[][]).map(([l, h]) => <li key={h}><Link href={h} className="inline-block py-1 hover:text-ink">{l}</Link></li>)}</ul>
            </div>
          ))}
        </div>
        <p className="wrap border-t border-line py-6 text-xs text-soft">© {new Date().getFullYear()} LUMORA. Photography from Unsplash.</p>
      </footer>
      <div role="status" aria-live="polite" className="fixed inset-x-4 bottom-4 z-50 flex justify-center">{toast && <p className="bg-ink px-5 py-3 text-sm text-white shadow-lg">{toast}</p>}</div>
    </>
  );
}
