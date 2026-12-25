export default function Loading() {
  return <div className="wrap grid grid-cols-2 gap-4 py-10 lg:grid-cols-4" role="status" aria-label="Loading">{[0, 1, 2, 3].map((i) => <div key={i} className="aspect-[4/5] animate-pulse bg-sand" />)}</div>;
}
