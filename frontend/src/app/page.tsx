import Image from 'next/image';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ProductGrid } from '@/components/product-card';
import type { Category, Page, Product } from '@/types';

export const dynamic = 'force-dynamic';
const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&h=1500&q=75`;

const Section = ({ eyebrow, title, href, children }: { eyebrow: string; title: string; href?: string; children: React.ReactNode }) => (
  <section className="wrap mt-20">
    <div className="mb-8 flex items-end justify-between gap-4">
      <div><p className="eyebrow">{eyebrow}</p><h2 className="mt-1 text-4xl sm:text-5xl">{title}</h2></div>
      {href && <Link href={href} className="shrink-0 py-2 text-sm underline underline-offset-4">View all</Link>}
    </div>
    {children}
  </section>
);

const Banner = ({ image, title, text, href }: { image: string; title: string; text: string; href: string }) => (
  <Link href={href} className="group relative block aspect-[4/5] overflow-hidden bg-ink sm:aspect-[5/4]">
    <Image src={photo(image)} alt="" fill sizes="(min-width:640px) 50vw, 100vw" className="object-cover opacity-75 transition duration-700 group-hover:scale-105" />
    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 p-6 text-white sm:p-10">
      <h2 className="text-4xl">{title}</h2><p className="mt-1 text-sm">{text}</p>
    </div>
  </Link>
);

export default async function Home() {
  const get = (q: string) => api<Page<Product>>(`/products?limit=4&${q}`).then((d) => d.items);
  const [cats, featured, fresh, best] = await Promise.all([api<{ items: Category[] }>('/categories'), get('featured=true'), get('sort=newest'), get('sort=popular')]);
  return (
    <>
      <section className="grid bg-sand lg:grid-cols-2">
        <div className="order-2 flex flex-col justify-center px-6 py-14 sm:px-12 lg:order-1 lg:px-20">
          <p className="eyebrow">The winter edit</p>
          <h1 className="mt-4 text-5xl leading-[1.02] sm:text-7xl">Quiet pieces,<br />made to stay.</h1>
          <p className="mt-5 max-w-md text-soft">Considered tailoring, soft layers and objects for a slower home.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/shop" className="btn">Shop the collection</Link><Link href="/categories/sale" className="btn-light">View sale</Link></div>
        </div>
        <div className="relative order-1 aspect-[4/5] sm:aspect-[5/4] lg:order-2 lg:aspect-auto lg:min-h-[640px]">
          <Image src={photo('1509631179647-0177331693ae')} alt="Model in a white sleeveless top" fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
        </div>
      </section>
      <Section eyebrow="Explore" title="Shop by category">
        <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
          {cats.items.map((c) => (
            <Link key={c._id} href={`/categories/${c.slug}`} className="group">
              <div className="relative aspect-[3/4] overflow-hidden bg-sand">{c.image && <Image src={c.image} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover transition duration-500 group-hover:scale-105" />}</div>
              <h3 className="mt-3 text-2xl">{c.name}</h3><p className="text-sm text-soft">{c.description}</p>
            </Link>
          ))}
        </div>
      </Section>
      <Section eyebrow="Chosen by us" title="Featured" href="/shop"><ProductGrid items={featured} /></Section>
      <Section eyebrow="Just in" title="New arrivals" href="/categories/new-arrivals"><ProductGrid items={fresh} /></Section>
      <section className="wrap mt-20 grid gap-4 sm:grid-cols-2">
        <Banner image="1787009357835-426adbefab1b" title="Outerwear" text="Coats with room to layer." href="/categories/women" />
        <Banner image="1617114919297-3c8ddb01f599" title="Menswear" text="Field jackets and suede." href="/categories/men" />
      </section>
      <Section eyebrow="Loved most" title="Best sellers" href="/shop?sort=popular"><ProductGrid items={best} /></Section>
      <section className="mt-20 bg-ink text-white">
        <div className="wrap max-w-3xl py-20 text-center">
          <p className="eyebrow">Our story</p>
          <h2 className="mt-3 text-4xl sm:text-5xl">Fewer things, chosen well.</h2>
          <p className="mt-5 text-sm leading-7 text-stone-300">LUMORA began with a simple idea: a wardrobe should feel calm. We work in small runs, favour natural textures and design pieces that sit easily together, season after season.</p>
        </div>
      </section>
      <Section eyebrow="Sample testimonials" title="What shoppers say">
        <div className="grid gap-6 md:grid-cols-3">
          {[['The blazer fits beautifully and feels far more expensive than it is.', 'Sample customer, Lahore'], ['Simple ordering and the parcel was wrapped with real care.', 'Sample customer, Karachi'], ['The candles and cushions made my desk corner feel new.', 'Sample customer, Islamabad']].map(([quote, who]) => (
            <figure key={who} className="border-t border-ink pt-5"><blockquote className="font-serif text-2xl">“{quote}”</blockquote><figcaption className="mt-3 text-xs uppercase tracking-widest text-soft">{who}</figcaption></figure>
          ))}
        </div>
      </Section>
      <Section eyebrow="@lumora" title="From the gallery">
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-6">
          {['1612731486606-2614b4d74921', '1473188588951-666fce8e7c68', '1662532577856-e8ee8b138a8b', '1524805444758-089113d48a6d', '1587201613894-5f42b3abd72b', '1622519407650-3df9883f76a5'].map((id) => (
            <Link key={id} href="/shop" className="relative aspect-square bg-sand" aria-label="Shop the look"><Image src={photo(id)} alt="" fill sizes="(min-width:1024px) 16vw, 33vw" className="object-cover" /></Link>
          ))}
        </div>
      </Section>
    </>
  );
}
