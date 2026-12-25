import Link from 'next/link';
export default function NotFound() {
  return <div className="wrap py-24 text-center"><h1 className="text-5xl">Page not found</h1><Link href="/shop" className="btn mt-8">Browse the shop</Link></div>;
}
