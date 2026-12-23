import { Link, type LinkProps } from '@tanstack/react-router';

function NavLink({ to, children }: { to: LinkProps['to']; children: string }) {
  return (
    <Link
      to={to}
      className="border-b-[3px] border-transparent px-0.5 pt-2.5 pb-[7px] hover:border-line"
      activeProps={{ className: 'border-ink!' }}
    >
      {children}
    </Link>
  );
}

export default function Navbar() {
  return (
    <header className="border-b-[3px] border-line">
      <nav className="flex flex-wrap items-center justify-between gap-x-3 sm:gap-x-7 px-4 py-2 sm:px-8">
        <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-7">
          <Link to="/" className="flex items-center gap-3 font-pixel text-2xl">
            <svg
              aria-hidden="true"
              viewBox="0 0 3 2"
              shapeRendering="crispEdges"
              className="h-[18px] w-[27px] text-you"
            >
              <path fill="currentColor" d="M1 0h1v1h-1zM0 1h3v1h-3z" />
            </svg>
            Tetris Battle
          </Link>
          <NavLink to="/room">Play</NavLink>
          <NavLink to="/about">About</NavLink>
        </div>
        <NavLink to="/login">Login</NavLink>
      </nav>
    </header>
  );
}
