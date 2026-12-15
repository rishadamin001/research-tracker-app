const configured = import.meta.env.VITE_PRIVACY_CONTACT_EMAIL?.trim();
const address = typeof configured === 'string' && /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(configured) ? configured : '';

export function PrivacyContact({ forDeletion = false }: { forDeletion?: boolean }) {
  if (!address) return null;
  return <p>{forDeletion ? 'If you cannot access the Google account you registered with, contact ' : 'For private support and privacy questions, contact '}
    <a href={'mailto:' + encodeURIComponent(address)}>{address}</a>{forDeletion ? ' for help verifying ownership.' : '.'}</p>;
}
