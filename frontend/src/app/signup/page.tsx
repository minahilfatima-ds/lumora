import { AuthForm } from '@/components/auth-form';

export const metadata = { title: 'Create account' };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; token?: string }> }) {
  const { next, token } = await searchParams;
  return <AuthForm mode="signup" next={next} token={token} />;
}
