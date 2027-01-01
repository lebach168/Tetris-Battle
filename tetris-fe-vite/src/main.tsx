import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import { settings } from '@/game/settings';
import { routeTree } from './routeTree.gen';

const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

/** Lets globals.css colour the whole site, page background included, for the chosen style. */
const applyLook = () => {
  document.documentElement.dataset.look = settings.get().look;
};
applyLook();
settings.subscribe(applyLook);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
