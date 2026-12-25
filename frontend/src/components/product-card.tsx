'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { useShop } from '@/store/shop';
import { money } from '@/lib/money';
import type { Product } from '@/types';

export function ProductCard({ product: p }: { product: Product }) {
  const { wishlist, toggleWish, say } = useShop();
  const router = useRouter();
  const saved = wishlist.some((w) => w._id === p._id);
  return (
    <article className="group relative">
      <Link href={`/product/${p.slug}`}>
        <div className="relative aspect-[4/5] overflow-hidden bg-sand">
          <Image src={p.images[0]} alt={p.name} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
          {p.stock === 0 ? <span className="absolute left-0 top-3 bg-white px-3 py-1 text-xs">Sold out</span>
            : p.compareAtPrice > p.price && <span className="absolute left-0 top-3 bg-ink px-3 py-1 text-xs text-white">−{Math.round((1 - p.price / p.compareAtPrice) * 100)}%</span>}
        </div>
        <h3 className="mt-3 text-lg leading-tight sm:text-xl">{p.name}</h3>
        <p className="mt-1 flex flex-wrap gap-x-2 text-sm">
          <span className="font-medium">{money(p.price)}</span>
          {p.compareAtPrice > p.price && <s className="text-soft">{money(p.compareAtPrice)}</s>}
        </p>
      </Link>
      <button className="absolute right-2 top-2 grid size-11 place-items-center rounded-full bg-white/90" aria-pressed={saved} aria-label={`Save ${p.name}`}
        onClick={async () => { try { if (!(await toggleWish(p))) router.push('/login'); } catch (e: any) { say(e.message); } }}>
        <Heart className={`size-5 ${saved ? 'fill-ink' : ''}`} />
      </button>
    </article>
  );
}

export const ProductGrid = ({ items }: { items: Product[] }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 lg:grid-cols-4">{items.map((p) => <ProductCard key={p._id} product={p} />)}</div>
);
