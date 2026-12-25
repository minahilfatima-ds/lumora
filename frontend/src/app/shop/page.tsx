import { Listing, type Query } from '@/components/listing';

export const metadata = { title: 'Shop' };

export default async function Shop({ searchParams }: { searchParams: Promise<Query> }) {
  return <div className="wrap py-10"><h1 className="mb-8 text-5xl">Shop all</h1><Listing query={await searchParams} path="/shop" /></div>;
}
