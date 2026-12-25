import { money } from '@/lib/money';
import type { Quote } from '@/types';

export function Summary({ quote }: { quote?: Pick<Quote, 'subtotal' | 'discount' | 'shipping' | 'total'> }) {
  if (!quote) return <p className="text-sm text-soft">Calculating…</p>;
  const rows: [string, string][] = [['Subtotal', money(quote.subtotal)], ['Discount', quote.discount ? `−${money(quote.discount)}` : money(0)], ['Shipping', quote.shipping ? money(quote.shipping) : 'Free']];
  return (
    <dl className="space-y-3 text-sm">
      {rows.map(([k, v]) => <div key={k} className="flex justify-between"><dt>{k}</dt><dd>{v}</dd></div>)}
      <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold"><dt>Total</dt><dd>{money(quote.total)}</dd></div>
    </dl>
  );
}
