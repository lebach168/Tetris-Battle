import { createFileRoute } from '@tanstack/react-router';
import RoomList from '@/components/RoomList';

export const Route = createFileRoute('/room')({
  component: RoomList,
});
