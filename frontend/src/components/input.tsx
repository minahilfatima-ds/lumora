import type { InputHTMLAttributes, Ref } from 'react';

export function Input({ label, error, ref, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; ref?: Ref<HTMLInputElement> }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest">{label}</span>
      <input ref={ref} aria-invalid={!!error} className={`field ${error ? 'border-danger' : ''}`} {...props} />
      {error && <span role="alert" className="mt-1 block text-sm text-danger">{error}</span>}
    </label>
  );
}
