import { createFileRoute } from '@tanstack/react-router';
import SoloScreen from '@/components/match/SoloScreen';

export const Route = createFileRoute('/solo')({
  component: SoloScreen,
});
