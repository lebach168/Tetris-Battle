import { useSyncExternalStore } from 'react';
import { settings } from '@/game/settings';

export const useSettings = () => useSyncExternalStore(settings.subscribe, settings.get);
