const currency = process.env.NEXT_PUBLIC_CURRENCY ?? 'PKR';
export const money = (n: number) => new Intl.NumberFormat('en-PK', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n);
