import { useState } from 'react';
import type { User } from '@supabase/supabase-js';

export function googleDisplayName(user: User) {
  const name = user.user_metadata.full_name ?? user.user_metadata.name;
  return typeof name === 'string' ? name.trim().slice(0, 100) : '';
}

export function AccountAvatar({ user, name }: { user: User; name?: string }) {
  const picture = user.user_metadata.avatar_url ?? user.user_metadata.picture;
  const [failedPicture, setFailedPicture] = useState('');
  let source = '';
  if (typeof picture === 'string') {
    try {
      const url = new URL(picture);
      if (url.protocol === 'https:' && !url.username && !url.password &&
          ['lh3.googleusercontent.com', 'lh4.googleusercontent.com', 'lh5.googleusercontent.com', 'lh6.googleusercontent.com'].includes(url.host)) source = url.href;
    } catch { /* Initials remain available. */ }
  }
  const initials = (name || googleDisplayName(user) || user.email || 'Researcher')
    .split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('').toUpperCase();
  return <span className="atlas-account-avatar" aria-hidden="true">
    {source && source !== failedPicture ? <img src={source} alt="" referrerPolicy="no-referrer" onError={() => setFailedPicture(source)} /> : initials}
  </span>;
}
