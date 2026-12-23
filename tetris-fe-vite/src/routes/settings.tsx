import { createFileRoute } from '@tanstack/react-router';
import SettingsForm from '@/components/SettingsForm';

export const Route = createFileRoute('/settings')({
  component: SettingsForm,
});
