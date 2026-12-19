import {useGuided} from '../guided/context';
const address = import.meta.env.VITE_PRIVACY_CONTACT_EMAIL?.trim() ?? '';

export function PrivacyContact() {
  const {bn}=useGuided();

  if (!/^[a-z0-9._+-]+@[a-z0-9.-]+[.][a-z]{2,}$/i.test(address)) return <p>{bn?"ব্যক্তিগত সহায়তার জন্য এখনও ইমেইল ঠিকানা দেওয়া হয়নি।":"A private support email has not been configured."}</p>;
  return <p>{bn?"ব্যক্তিগত সহায়তা বা গোপনীয়তা নিয়ে প্রশ্ন থাকলে লিখুন":"For private support or privacy questions, email"} <a style={{overflowWrap:'anywhere'}} href={'mailto:' + address}>{address}</a>{bn?"।":"."}</p>;
}
