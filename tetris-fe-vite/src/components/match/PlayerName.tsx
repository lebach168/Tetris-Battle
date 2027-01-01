export default function PlayerName({
  name,
  color,
  note,
}: {
  name: string;
  color: string;
  note?: string;
}) {
  return (
    <h2 className="mb-2.5 flex items-center gap-2.5 font-pixel text-[22px] leading-7">
      <span className={`size-[15px] shrink-0 ${color}`} />
      <span className="max-w-[9ch] truncate sm:max-w-none">{name}</span>
      <span role="status" className="text-lg text-ink-soft">
        {note}
      </span>
    </h2>
  );
}
