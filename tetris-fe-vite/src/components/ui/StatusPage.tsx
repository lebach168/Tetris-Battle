import type { ReactNode } from 'react';

/** A whole page that only has one thing to say, such as an error. */
export default function StatusPage({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-20 text-center">
      <h1 className="font-pixel text-5xl">{title}</h1>
      <p className="max-w-[46ch]">{text}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}
