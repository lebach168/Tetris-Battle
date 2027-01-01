import { Link, type LinkProps } from '@tanstack/react-router';

function NavLink({
  to,
  className = '',
  children,
}: {
  to: LinkProps['to'];
  className?: string;
  children: string;
}) {
  return (
    <Link
      to={to}
      className={`border-b-[3px] border-transparent px-0.5 pt-2.5 pb-[7px] hover:border-line ${className}`}
      activeProps={{ className: 'border-ink!' }}
    >
      {children}
    </Link>
  );
}

export default function Navbar() {
  return (
    <header className="site-header border-b-[3px] border-line">
      <nav className="flex flex-wrap items-center justify-between gap-x-3 sm:gap-x-7 px-4 py-2 sm:px-8">
        <div className="contents sm:flex sm:items-center sm:gap-x-7">
          <Link
            to="/"
            className="-order-2 flex min-w-[calc(100%-4.5rem)] items-center gap-3 font-pixel text-2xl sm:min-w-0"
          >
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
          <NavLink to="/solo">Solo</NavLink>
          <NavLink to="/replays">Replays</NavLink>
          <NavLink to="/about">How to play</NavLink>
        </div>
        <div className="contents sm:flex sm:items-center sm:gap-x-7">
          <NavLink to="/settings">Settings</NavLink>
          {/* On a phone it shares the first line with the name. */}
          <NavLink to="/login" className="-order-1 sm:order-none">
            Login
          </NavLink>
        </div>
      </nav>
    </header>
  );
}
