const TONES = {
  primary: 'bg-butter hover:bg-butter-deep',
  surface: 'bg-surface hover:bg-white',
  ground: 'bg-ground hover:bg-ground-deep',
};

export type ButtonTone = keyof typeof TONES;

/** Shared look, also used by links that act as buttons. */
export const buttonClass = (tone: ButtonTone = 'primary') =>
  `notch focus-inset inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 px-5 py-2 font-pixel text-xl leading-6 text-ink disabled:cursor-not-allowed disabled:bg-ground-deep disabled:text-ink-soft ${TONES[tone]}`;
