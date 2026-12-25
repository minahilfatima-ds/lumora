import { notFound } from 'next/navigation';
import { Listing, type Query } from '@/components/listing';
import { api } from '@/lib/api';
import type { Category } from '@/types';

const virtual: Record<string, { name: string; description: string }> = {
  sale: { name: 'Sale', description: 'Past favourites at a gentler price.' },
  'new-arrivals': { name: 'New Arrivals', description: 'Fresh from the studio.' },
};

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Query> }) {
  const { slug } = await params;
  const info = virtual[slug] ?? (await api<{ items: Category[] }>('/categories')).items.find((c) => c.slug === slug);
  if (!info) notFound();
  return (
    <div className="wrap py-10">
      <h1 className="text-5xl">{info.name}</h1>
      <p className="mb-8 mt-2 text-sm text-soft">{info.description}</p>
      <Listing query={await searchParams} path={`/categories/${slug}`} category={slug} />
    </div>
  );
}
