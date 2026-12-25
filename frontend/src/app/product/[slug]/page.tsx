import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { api } from '@/lib/api';
import { ProductGrid } from '@/components/product-card';
import { ProductView } from './view';
import type { Page, Product } from '@/types';

type Props = { params: Promise<{ slug: string }> };
const load = async (slug: string) => {
  try { return (await api<{ product: Product }>(`/products/${encodeURIComponent(slug)}`)).product; }
  catch (e: any) { if (e.status === 404) notFound(); throw e; }
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).slug);
  return { title: p.name, description: p.description };
}

export default async function ProductPage({ params }: Props) {
  const product = await load((await params).slug);
  const [reviews, related] = await Promise.all([
    api<{ items: { _id: string; name: string; rating: number; comment: string }[] }>(`/products/${product._id}/reviews`),
    api<Page<Product>>(`/products?category=${product.category.slug}&limit=5`),
  ]);
  return (
    <div className="wrap py-8">
      <ProductView key={product._id} product={product} />
      <section className="mt-20 max-w-3xl">
        <h2 className="text-4xl">Reviews</h2>
        {reviews.items.length ? reviews.items.map((r) => (
          <article key={r._id} className="mt-5 border-t border-line pt-4"><p className="text-gold" aria-label={`${r.rating} out of 5`}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</p><p className="mt-1">{r.comment}</p><p className="mt-1 text-xs text-soft">{r.name}</p></article>
        )) : <p className="mt-3 text-sm text-soft">No reviews yet.</p>}
      </section>
      <section className="mt-20"><h2 className="mb-6 text-4xl">You may also like</h2><ProductGrid items={related.items.filter((p) => p._id !== product._id).slice(0, 4)} /></section>
    </div>
  );
}
