import AuthForm from '@/components/auth/AuthForm';

export const metadata = {
  title: 'Log in — Athenaeum',
};

export default function LoginPage() {
  return (
    <div className="flex items-center justify-center py-16 px-4">
      <AuthForm mode="login" />
    </div>
  );
}
