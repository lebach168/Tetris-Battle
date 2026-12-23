import { useState } from 'react';

const CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function readGuestId(): string {
  let id = sessionStorage.getItem('guest_id');
  if (!id) {
    id = 'guest_';
    for (let i = 0; i < 4; i++) {
      id += CHARACTERS.charAt(Math.floor(Math.random() * CHARACTERS.length));
    }
    sessionStorage.setItem('guest_id', id);
  }
  return id;
}

export function useGuestId(): string {
  const [guestId] = useState(readGuestId);
  return guestId;
}
