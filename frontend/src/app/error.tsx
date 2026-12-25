'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="wrap py-24 text-center"><h1 className="text-5xl">Something went wrong</h1><p className="mt-3 text-soft">Please check the API server is running, then try again.</p><button onClick={reset} className="btn mt-8">Try again</button></div>;
}
