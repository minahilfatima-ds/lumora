import { AuthForm } from '@/components/auth-form';

export const metadata = { title: 'Forgot password' };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; token?: string }> }) {
  const { next, token } = await searchParams;
  return <AuthForm mode="forgot" next={next} token={token} />;
}
