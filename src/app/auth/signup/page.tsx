import AuthForm from '@/components/auth/AuthForm';

export const metadata = {
  title: 'Sign up — Athenaeum',
};

export default function SignupPage() {
  return (
    <div className="flex items-center justify-center py-16 px-4">
      <AuthForm mode="signup" />
    </div>
  );
}
