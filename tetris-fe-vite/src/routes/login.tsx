import { createFileRoute } from '@tanstack/react-router';
import LoginCard from '@/components/LoginCard';

export const Route = createFileRoute('/login')({
  component: LoginPage,
});

function LoginPage() {
  return (
    <div className="flex justify-center px-4 py-14">
      <LoginCard />
    </div>
  );
}
