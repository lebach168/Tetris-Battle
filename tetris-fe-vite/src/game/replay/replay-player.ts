import { Emitter } from '@/game/emitter';
import { PlaybackSide } from '@/game/replay/playback-side';
import { TICKS_PER_SECOND } from '@/game/replay/simulator';
import type { Replay } from '@/game/replay/types';

export const SPEEDS = [0.5, 1, 2, 4];

/** Longest step between two drawn frames. A tab that was hidden carries on where it stopped. */
const MAX_STEP_MS = 250;
/** Jumping to an attack lands this long before it, to show it coming. */
const LEAD_IN = TICKS_PER_SECOND;

/** Garbage rows reaching the other board. `from` is the index of the player who sent them. */
export type Attack = { frame: number; rows: number; from: number };

/** Plays, pauses and seeks a recorded match. The UI subscribes and reads the getters. */
export class ReplayPlayer extends Emitter {
  readonly frames: number;
  readonly attacks: Attack[];
  readonly sides: [PlaybackSide, PlaybackSide];

  /** Where we are, in ticks. Fractions carry over between drawn frames. */
  private position: number;
  private speed = 1;
  private isPlaying = false;
  private animationFrameId = 0;
  private lastTime = 0;

  constructor(replay: Replay, startSeconds = 0) {
    super();
    this.frames = replay.frames;
    this.attacks = replay.tracks
      .flatMap(({ garbage }, to) =>
        garbage.map(({ frame, rows }): Attack => ({ frame, rows, from: 1 - to })),
      )
      .sort((a, b) => a.frame - b.frame);
    this.position = this.clamp(startSeconds * TICKS_PER_SECOND);

    const side = (index: 0 | 1) =>
      new PlaybackSide(
        replay.tracks[index],
        replay.frames,
        this.attacks.filter(({ from }) => from === index),
        this,
      );
    this.sides = [side(0), side(1)];
  }

  // --- Read by the UI ---

  getFrame = () => Math.floor(this.position);
  getSpeed = () => this.speed;
  getIsPlaying = () => this.isPlaying;
  getIsAtEnd = () => this.position >= this.frames;

  // --- Commands ---

  play = () => {
    if (this.isPlaying) return;
    if (this.getIsAtEnd()) this.position = 0;
    this.isPlaying = true;
    this.lastTime = performance.now();
    this.animationFrameId = requestAnimationFrame(this.loop);
    this.emit();
  };

  pause = () => {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    cancelAnimationFrame(this.animationFrameId);
    this.emit();
  };

  toggle = () => (this.isPlaying ? this.pause() : this.play());

  setSpeed = (speed: number) => {
    this.speed = speed;
    this.emit();
  };

  seek = (frame: number) => {
    this.position = this.clamp(frame);
    if (this.getIsAtEnd()) this.pause();
    this.emit();
  };

  skip = (seconds: number) => this.seek(this.position + seconds * TICKS_PER_SECOND);

  /** Moves by single ticks, which only makes sense on a still picture. */
  step = (ticks: number) => {
    this.pause();
    this.seek(this.getFrame() + ticks);
  };

  previousAttack = () => {
    // A little slack, so that pressing twice while playing goes back two attacks.
    const before = this.position - LEAD_IN;
    const earlier = this.attacks.filter(({ frame }) => frame - LEAD_IN < before);
    this.seek((earlier.at(-1)?.frame ?? 0) - LEAD_IN);
  };

  nextAttack = () => {
    const next = this.attacks.find(({ frame }) => frame - LEAD_IN > this.position);
    this.seek(next ? next.frame - LEAD_IN : this.frames);
  };

  private clamp(position: number) {
    return Math.min(this.frames, Math.max(0, position));
  }

  private loop = (time: number) => {
    const elapsed = Math.min(MAX_STEP_MS, Math.max(0, time - this.lastTime));
    this.lastTime = time;
    this.animationFrameId = requestAnimationFrame(this.loop);

    const before = this.getFrame();
    this.position = this.clamp(this.position + (elapsed / 1000) * TICKS_PER_SECOND * this.speed);
    if (this.getIsAtEnd()) this.pause();
    else if (this.getFrame() !== before) this.emit();
  };
}
