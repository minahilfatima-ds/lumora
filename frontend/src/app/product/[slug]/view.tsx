'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Heart, Minus, Plus } from 'lucide-react';
import { useShop } from '@/store/shop';
import { money } from '@/lib/money';
import { api } from '@/lib/api';
import { ProductGrid } from '@/components/product-card';
import type { Product } from '@/types';

const RECENT = 'lumora-recent';

export function ProductView({ product: p }: { product: Product }) {
  const { add, toggleWish, wishlist, say } = useShop();
  const router = useRouter();
  const [image, setImage] = useState(0);
  const [size, setSize] = useState('');
  const [color, setColor] = useState(p.colors[0]?.name ?? '');
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState<Product[]>([]);
  const saved = wishlist.some((w) => w._id === p._id);

  useEffect(() => {
    let ids: string[] = [];
    try { ids = JSON.parse(localStorage.getItem(RECENT) ?? '[]').filter((i: string) => i !== p._id); } catch {}
    if (ids.length) api(`/products?ids=${ids.join(',')}&limit=4`).then((d) => setRecent(d.items)).catch(() => {});
    try { localStorage.setItem(RECENT, JSON.stringify([p._id, ...ids].slice(0, 4))); } catch {}
  }, [p._id]);

  async function addToBag() {
    if (p.sizes.length && !size) return setError('Please choose a size.');
    setError(''); setBusy(true);
    try { await add({ productId: p._id, slug: p.slug, name: p.name, image: p.images[0], price: p.price, stock: p.stock, size, color, quantity }); }
    catch (e: any) { setError(e.message); }
    setBusy(false);
  }

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-14">
        <div>
          <div className="relative aspect-[4/5] bg-sand"><Image src={p.images[image]} alt={`${p.name}, view ${image + 1}`} fill priority sizes="(min-width:1024px) 55vw, 100vw" className="object-cover" /></div>
          <div className="mt-3 flex gap-3">
            {p.images.map((src, i) => (
              <button key={src} onClick={() => setImage(i)} aria-label={`Show image ${i + 1}`} aria-current={i === image} className={`relative aspect-[4/5] w-20 border-2 bg-sand ${i === image ? 'border-ink' : 'border-transparent'}`}>
                <Image src={src} alt="" fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
        </div>
        <div>
          <Link href={`/categories/${p.category.slug}`} className="eyebrow">{p.category.name}</Link>
          <h1 className="mt-2 text-4xl sm:text-5xl">{p.name}</h1>
          <p className="mt-4 flex flex-wrap items-baseline gap-3 text-xl">
            {money(p.price)}
            {p.compareAtPrice > p.price && <><s className="text-base text-soft">{money(p.compareAtPrice)}</s><span className="text-sm text-gold">{Math.round((1 - p.price / p.compareAtPrice) * 100)}% off</span></>}
          </p>
          <p className="mt-5 leading-7 text-soft">{p.description}</p>
          {p.colors.length > 0 && (
            <fieldset className="mt-7"><legend className="text-sm">Colour: <b>{color}</b></legend>
              <div className="mt-2 flex gap-3">{p.colors.map((c) => <button key={c.name} onClick={() => setColor(c.name)} aria-label={c.name} aria-pressed={c.name === color} style={{ background: c.hex }} className={`size-11 rounded-full border border-line ${c.name === color ? 'ring-2 ring-ink ring-offset-2' : ''}`} />)}</div>
            </fieldset>
          )}
          {p.sizes.length > 0 && (
            <fieldset className="mt-6"><legend className="text-sm">Size</legend>
              <div className="mt-2 flex flex-wrap gap-2">{p.sizes.map((s) => <button key={s} onClick={() => { setSize(s); setError(''); }} aria-pressed={s === size} className={`size-12 border text-sm ${s === size ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}>{s}</button>)}</div>
            </fieldset>
          )}
          <p className="mt-6 text-sm" aria-live="polite">{p.stock === 0 ? 'Out of stock' : p.stock < 8 ? `Only ${p.stock} left` : 'In stock'}</p>
          <div className="mt-3 flex gap-2">
            <div className="flex items-center border border-line bg-white">
              <button className="grid size-11 place-items-center" aria-label="Decrease quantity" onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus className="size-4" /></button>
              <span className="w-6 text-center" aria-live="polite">{quantity}</span>
              <button className="grid size-11 place-items-center" aria-label="Increase quantity" onClick={() => setQuantity(Math.min(10, p.stock || 1, quantity + 1))}><Plus className="size-4" /></button>
            </div>
            <button className="btn flex-1" disabled={busy || p.stock === 0} onClick={addToBag}>{busy ? 'Adding…' : 'Add to bag'}</button>
            <button className="grid size-12 place-items-center border border-ink" aria-label="Save to wishlist" aria-pressed={saved} onClick={async () => { try { if (!(await toggleWish(p))) router.push('/login'); } catch (e: any) { say(e.message); } }}><Heart className={`size-5 ${saved ? 'fill-ink' : ''}`} /></button>
          </div>
          {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
          <div className="mt-8 border-t border-line text-sm">
            <details className="border-b border-line py-4"><summary>Product details</summary><ul className="mt-3 list-disc pl-5 text-soft">{p.details.map((d) => <li key={d}>{d}</li>)}</ul></details>
            <details className="border-b border-line py-4"><summary>Shipping</summary><p className="mt-3 text-soft">Standard delivery PKR 250, free over PKR 10,000. Express delivery PKR 600.</p></details>
          </div>
        </div>
      </div>
      {recent.length > 0 && <section className="mt-20"><h2 className="mb-6 text-4xl">Recently viewed</h2><ProductGrid items={recent} /></section>}
    </>
  );
}
