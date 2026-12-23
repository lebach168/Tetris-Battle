import { useEffect, useState } from 'react';
import Button from '@/components/ui/Button';
import Panel from '@/components/ui/Panel';
import TextField from '@/components/ui/TextField';
import { fitName } from '@/game/player';
import {
  type Action,
  ACTION_LABELS,
  ACTIONS,
  DEFAULT_KEYS,
  keyLabel,
  normalizeKey,
  PAUSE_KEY,
  settings,
} from '@/game/settings';
import { useSettings } from '@/hooks/useSettings';

function NameField() {
  const [name, setName] = useState(settings.get().name);
  return (
    <TextField
      label="Player name"
      className="max-w-80"
      autoComplete="nickname"
      spellCheck={false}
      value={name}
      onChange={(event) => {
        const next = fitName(event.target.value);
        setName(next);
        if (next.trim()) settings.update({ name: next.trim() });
      }}
      onBlur={() => setName(settings.get().name)}
    />
  );
}

function KeyBindingList() {
  const { keys } = useSettings();
  const [listening, setListening] = useState<Action | null>(null);

  useEffect(() => {
    if (!listening) return;
    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.key !== PAUSE_KEY) settings.bind(listening, normalizeKey(event.key));
      setListening(null);
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [listening]);

  return (
    <ul>
      {ACTIONS.map((action) => (
        <li
          key={action}
          className="flex items-center justify-between gap-4 border-b-2 border-ground py-2 last:border-b-0"
        >
          {ACTION_LABELS[action]}
          <Button
            tone={listening === action ? 'primary' : 'ground'}
            className="min-w-36"
            aria-label={`Change the key for ${ACTION_LABELS[action]}, now ${keyLabel(keys[action])}`}
            onClick={() => setListening(action)}
            onBlur={() => setListening(null)}
          >
            {listening === action ? 'Press a key' : keyLabel(keys[action])}
          </Button>
        </li>
      ))}
    </ul>
  );
}

export default function SettingsForm() {
  const { showGhost } = useSettings();
  return (
    <div className="mx-auto w-full max-w-[640px] px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-pixel text-5xl">Settings</h1>
      <p className="mt-2 text-ink-soft">Changes are saved in this browser as you make them.</p>

      <div className="mt-8 flex flex-col gap-6">
        <NameField />
        <label className="flex w-fit cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="size-5 accent-ink"
            checked={showGhost}
            onChange={(event) => settings.update({ showGhost: event.target.checked })}
          />
          Show where the piece will land
        </label>
      </div>

      <div className="mt-10 mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-pixel text-2xl">Keys</h2>
        <Button tone="surface" onClick={() => settings.update({ keys: DEFAULT_KEYS })}>
          Reset keys
        </Button>
      </div>
      <Panel>
        <KeyBindingList />
      </Panel>
    </div>
  );
}
