// The stroke icons of the mocks (icons.ts): the sprite once per page, then <use> by id.
import { SYMBOLS } from '../icons';

export const Icon = ({ id, size }: { id: string; size?: 'lg' | 'xl' }) => (
  <svg className={size ? `i i-${size}` : 'i'} aria-hidden="true"><use href={`#${id}`} /></svg>
);

export const IconSprite = () => (
  <svg width="0" height="0" className="sprite" aria-hidden="true" dangerouslySetInnerHTML={{ __html: SYMBOLS }} />
);
