const address = import.meta.env.VITE_PRIVACY_CONTACT_EMAIL?.trim() ?? '';

export function PrivacyContact() {
  if (!/^[a-z0-9._+-]+@[a-z0-9.-]+[.][a-z]{2,}$/i.test(address)) return <p>A private support email has not been configured.</p>;
  return <p>For private support or privacy questions, email <a style={{overflowWrap:'anywhere'}} href={'mailto:' + address}>{address}</a>.</p>;
}
