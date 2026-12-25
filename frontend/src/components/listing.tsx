import Link from 'next/link';
import { api } from '@/lib/api';
import { ProductGrid } from './product-card';
import type { Category, Page, Product } from '@/types';

export type Query = Record<string, string | string[] | undefined>;

/** Filters are plain GET forms, so every filtered view has a shareable URL. */
export async function Listing({ query, path, category }: { query: Query; path: string; category?: string }) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) { const value = [v].flat().filter(Boolean).join(','); if (value) params.set(k, value); }
  if (category) params.set('category', category);
  const [data, cats] = await Promise.all([api<Page<Product>>(`/products?${params}`), api<{ items: Category[] }>('/categories')]);
  const chosen = (k: string, v: string) => (params.get(k) ?? '').split(',').includes(v);
  const link = (page: number) => { const p = new URLSearchParams(params); if (category) p.delete('category'); p.set('page', String(page)); return `${path}?${p}`; };
  const group = (name: string, title: string, values: string[][]) => (
    <fieldset>
      <legend className="eyebrow mb-2">{title}</legend>
      <div className="flex flex-wrap gap-x-4 lg:block">
        {values.map(([v, label]) => <label key={v} className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" name={name} value={v} defaultChecked={chosen(name, v)} className="size-4 accent-ink" />{label}</label>)}
      </div>
    </fieldset>
  );
  return (
    <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
      <aside>
        <details className="border-y border-line py-3 lg:hidden"><summary className="text-sm font-medium uppercase tracking-widest">Filter and sort</summary>{filters()}</details>
        <div className="hidden lg:block">{filters()}</div>
      </aside>
      <section aria-label="Products">
        <p className="mb-4 text-sm text-soft">{data.total} {data.total === 1 ? 'piece' : 'pieces'}{query.search ? ` for “${query.search}”` : ''}</p>
        {data.items.length ? <ProductGrid items={data.items} /> : (
          <div className="border border-line px-6 py-16 text-center"><h2 className="text-3xl">Nothing matches yet</h2><p className="mt-2 text-sm text-soft">Try removing a filter.</p><Link href={path} className="btn mt-6">Clear filters</Link></div>
        )}
        {data.pages > 1 && (
          <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-4 text-sm">
            {data.page > 1 && <Link className="btn-light" href={link(data.page - 1)}>Previous</Link>}
            <span>{data.page} / {data.pages}</span>
            {data.page < data.pages && <Link className="btn-light" href={link(data.page + 1)}>Next</Link>}
          </nav>
        )}
      </section>
    </div>
  );

  function filters() {
    return (
      <form key={params.toString()} action={path} className="space-y-6 pt-4 lg:pt-0">
        {query.search && <input type="hidden" name="search" value={String(query.search)} />}
        <label className="block"><span className="eyebrow">Sort by</span>
          <select name="sort" defaultValue={params.get('sort') ?? 'newest'} className="field mt-2">
            <option value="newest">Newest</option><option value="popular">Most popular</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option>
          </select>
        </label>
        {!category && group('category', 'Category', [...cats.items.map((c) => [c.slug, c.name]), ['sale', 'Sale']])}
        <fieldset><legend className="eyebrow mb-2">Price (PKR)</legend>
          <div className="flex gap-2">
            <input name="min" type="number" min={0} defaultValue={params.get('min') ?? ''} placeholder="Min" aria-label="Minimum price" className="field min-w-0" />
            <input name="max" type="number" min={0} defaultValue={params.get('max') ?? ''} placeholder="Max" aria-label="Maximum price" className="field min-w-0" />
          </div>
        </fieldset>
        {group('size', 'Size', ['XS', 'S', 'M', 'L', 'XL', '40', '41', '42', '43', '44'].map((s) => [s, s]))}
        {group('color', 'Colour', ['Black', 'Ivory', 'Tan', 'Olive', 'Brown', 'Charcoal', 'Sage', 'Silver', 'Red'].map((c) => [c, c]))}
        {group('inStock', 'Availability', [['true', 'In stock only']])}
        <div className="flex gap-2"><button className="btn">Apply</button><Link href={path} className="self-center text-sm underline">Clear</Link></div>
      </form>
    );
  }
}
