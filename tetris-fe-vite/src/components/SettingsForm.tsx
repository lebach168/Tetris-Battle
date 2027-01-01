import { useCallback, useEffect, useState } from 'react';
import GameCanvas from '@/components/match/GameCanvas';
import Button from '@/components/ui/Button';
import Panel from '@/components/ui/Panel';
import TextField from '@/components/ui/TextField';
import { fitName } from '@/game/player';
import { drawPiece, PLAYER_PALETTE } from '@/game/renderer';
import {
  type Action,
  ACTION_LABELS,
  ACTIONS,
  DEFAULT_KEYS,
  keyLabel,
  type Look,
  LOOKS,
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

const LOOK_NAMES: Record<Look, string> = {
  '8bit': 'Style 1: 8-bit',
  gameboy: 'Style 2: Gameboy',
};

const T_PIECE = 3;
const noUpdates = () => () => {};

function LookOption({ look }: { look: Look }) {
  const isChosen = useSettings().look === look;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => drawPiece(ctx, T_PIECE, PLAYER_PALETTE, look),
    [look],
  );
  return (
    <label
      className={`cursor-pointer border-[3px] bg-surface p-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink ${isChosen ? 'border-ink' : 'border-line'}`}
    >
      <GameCanvas
        draw={draw}
        subscribe={noUpdates}
        label={`A piece in ${LOOK_NAMES[look]}`}
        className="aspect-[5/3] w-36"
      />
      <span className="mt-2.5 flex items-center gap-2">
        <input
          type="radio"
          name="look"
          className="size-4 accent-ink"
          checked={isChosen}
          onChange={() => settings.update({ look })}
        />
        {LOOK_NAMES[look]}
      </span>
    </label>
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
        <fieldset>
          <legend className="mb-1.5">Game style</legend>
          <div className="flex flex-wrap gap-3">
            {LOOKS.map((look) => (
              <LookOption key={look} look={look} />
            ))}
          </div>
        </fieldset>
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
