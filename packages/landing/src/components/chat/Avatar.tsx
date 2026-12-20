import type { FC } from 'react';
import type { User } from '@/lib/types';

interface AvatarProps {
  user: User;
  size?: 'sm' | 'md';
}

const SIZES = {
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-9 w-9 text-xs',
} as const;

const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

const Avatar: FC<AvatarProps> = ({ user, size = 'md' }) => (
  <span
    aria-hidden="true"
    className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white ${SIZES[size]}`}
    style={{ backgroundColor: user.color }}>
    {initials(user.name)}
  </span>
);

export default Avatar;
