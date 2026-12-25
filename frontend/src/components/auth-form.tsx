'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { useShop } from '@/store/shop';
import { api } from '@/lib/api';
import { Input } from './input';

export type Mode = 'login' | 'signup' | 'forgot' | 'reset';

const email = z.string().email('Enter a valid email');
const password = z.string().min(8, 'Use at least 8 characters').regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number');
const matching = (d: any) => d.password === d.confirm;
const mismatch = { message: 'Passwords do not match', path: ['confirm'] };
const schemas = {
  login: z.object({ email, password: z.string().min(1, 'Enter your password'), remember: z.boolean() }),
  signup: z.object({ name: z.string().trim().min(2, 'Enter your full name'), email, password, confirm: z.string(), terms: z.boolean().refine(Boolean, 'Please accept the terms') }).refine(matching, mismatch),
  forgot: z.object({ email }),
  reset: z.object({ password, confirm: z.string() }).refine(matching, mismatch),
};
const copy = {
  login: { eyebrow: 'Welcome back', title: 'Sign in', button: 'Sign in' },
  signup: { eyebrow: 'Welcome to LUMORA', title: 'Create account', button: 'Create account' },
  forgot: { eyebrow: 'Account help', title: 'Forgot password', button: 'Send reset link' },
  reset: { eyebrow: 'Account help', title: 'New password', button: 'Update password' },
};

export function AuthForm({ mode, next = '', token = '' }: { mode: Mode; next?: string; token?: string }) {
  const router = useRouter();
  const signedIn = useShop((s) => s.signedIn);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<any>({ resolver: zodResolver(schemas[mode] as any), defaultValues: { remember: false, terms: false } });
  const err = (n: string) => errors[n]?.message as string | undefined;

  async function submit(d: any) {
    setError('');
    try {
      if (mode === 'login' || mode === 'signup') {
        const { user } = await api(mode === 'login' ? '/auth/login' : '/auth/register', 'POST', mode === 'login' ? d : { name: d.name, email: d.email, password: d.password });
        await signedIn(user);
        // Only same-site paths, so ?next= cannot send people elsewhere.
        router.push(/^\/(?![/\\])/.test(next) ? next : '/account');
      } else {
        setMessage((await api(mode === 'forgot' ? '/auth/forgot-password' : '/auth/reset-password', 'POST', mode === 'forgot' ? d : { token, password: d.password })).message);
      }
    } catch (e: any) { setError(e.message); }
  }

  const secret = (name: string, label: string) => <Input label={label} type={show ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} error={err(name)} {...register(name)} />;

  return (
    <div className="grid lg:min-h-[760px] lg:grid-cols-2">
      <div className="relative min-h-52 bg-ink text-white">
        <Image src="https://images.unsplash.com/photo-1612731486606-2614b4d74921?auto=format&fit=crop&w=1200&h=1500&q=75" alt="" fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover opacity-70" />
        <div className="absolute inset-4 border border-white/40 sm:inset-8" />
        <div className="relative flex h-full flex-col justify-end p-9 sm:p-16">
          <p className="font-serif text-xl tracking-[0.4em]">LUMORA</p>
          <p className="mt-3 max-w-md font-serif text-4xl leading-tight sm:text-5xl">Dress quietly. Be remembered.</p>
          <p className="mt-4 hidden max-w-sm text-sm text-stone-200 sm:block">Save your favourites, follow your orders and check out faster.</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-6 py-14">
        <form onSubmit={handleSubmit(submit)} noValidate className="w-full max-w-md space-y-5">
          <div><p className="eyebrow">{copy[mode].eyebrow}</p><h1 className="mt-2 text-5xl">{copy[mode].title}</h1></div>
          {mode === 'signup' && <Input label="Full name" autoComplete="name" error={err('name')} {...register('name')} />}
          {mode !== 'reset' && <Input label="Email" type="email" autoComplete="email" error={err('email')} {...register('email')} />}
          {mode !== 'forgot' && secret('password', 'Password')}
          {(mode === 'signup' || mode === 'reset') && secret('confirm', 'Confirm password')}
          {mode !== 'forgot' && <button type="button" onClick={() => setShow(!show)} className="flex min-h-9 items-center gap-2 text-sm text-soft">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}{show ? 'Hide password' : 'Show password'}</button>}
          {mode === 'login' && (
            <div className="flex justify-between text-sm"><label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-ink" {...register('remember')} />Remember me</label><Link href="/forgot-password" className="underline">Forgot password?</Link></div>
          )}
          {mode === 'signup' && (
            <div>
              <label className="flex gap-2 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-ink" {...register('terms')} />I accept the terms and conditions.</label>
              <details className="mt-1 text-xs text-soft"><summary>Read the terms</summary><p className="mt-2">This is a demonstration store. We keep your name, email and order details to run your account. Do not enter real card details.</p></details>
              {err('terms') && <p role="alert" className="mt-1 text-sm text-danger">{err('terms')}</p>}
            </div>
          )}
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          {message && <p role="status" className="bg-sand p-3 text-sm">{message}</p>}
          <button className="btn w-full" disabled={isSubmitting}>{isSubmitting ? 'Please wait…' : copy[mode].button}</button>
          <p className="text-center text-sm">
            {mode === 'login' ? <>New here? <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="underline">Create an account</Link></>
              : <>Already have an account? <Link href="/login" className="underline">Sign in</Link></>}
          </p>
        </form>
      </div>
    </div>
  );
}
