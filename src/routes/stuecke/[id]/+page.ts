// Sucht die Melodie zur Adresse, z. B. /stuecke/entchen → "Alle meine Entchen".
import { error } from '@sveltejs/kit';
import { PIECES } from '$lib/pieces/pieces';

export function load({ params }) {
  const piece = PIECES.find((p) => p.id === params.id);
  if (!piece) error(404, 'Diese Melodie gibt es nicht.');
  return { piece };
}
