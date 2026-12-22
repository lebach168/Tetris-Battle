import { Link } from '@tanstack/react-router';
import { buttonClass } from '@/components/ui/button-class';

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-20 text-center">
      <h1 className="font-pixel text-6xl">404</h1>
      <p>This page does not exist.</p>
      <Link to="/" className={buttonClass()}>
        Back to rooms
      </Link>
    </div>
  );
}
