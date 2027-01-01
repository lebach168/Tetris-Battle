import { keyLabel } from '@/game/settings';
import { useSettings } from '@/hooks/useSettings';

/** Every control as [key, what it does], with the player's own keys. */
export function useControls() {
  const { keys } = useSettings();
  return [
    [`${keyLabel(keys.left)} ${keyLabel(keys.right)}`, 'Move'],
    [keyLabel(keys.down), 'Soft drop'],
    [keyLabel(keys.rotate), 'Rotate'],
    [keyLabel(keys.space), 'Hard drop'],
    [keyLabel(keys.rrotate), 'Rotate back'],
    [keyLabel(keys.hold), 'Hold'],
    ['Esc', 'Pause'],
  ];
}
