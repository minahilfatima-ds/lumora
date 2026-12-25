export default function loader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (!src.startsWith('https://images.unsplash.com/')) return src;
  const u = new URL(src);
  u.searchParams.set('w', String(width));
  u.searchParams.set('h', String(Math.round(width * 1.25)));
  u.searchParams.set('q', String(quality ?? 75));
  return u.toString();
}
