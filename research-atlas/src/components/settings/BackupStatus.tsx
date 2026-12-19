import {useGuided} from '../guided/context';
import { useState } from 'react';

export function BackupStatus({ date }: { date: string }) {
  const [now] = useState(Date.now);
  const overdue = !date || now - Date.parse(date) > 30 * 86_400_000;
  const {bn}=useGuided();
  if(bn)return <p className="muted">{date?<>শেষ ব্যাকআপ ডাউনলোড শুরু হয়েছিল <time dateTime={date}>{new Date(date).toLocaleDateString('bn-BD')}</time>।</>:'এই ব্রাউজারে ব্যাকআপ ডাউনলোডের রেকর্ড নেই।'} {overdue&&'ব্রাউজারের তথ্য মোছা বা ডিভাইস বদলানোর আগে নতুন কপি নিন।'}</p>;
  return <p className="muted">{date ? <>Last backup download started <time dateTime={date}>{new Date(date).toLocaleDateString()}</time>.</> : 'No backup download is recorded in this browser.'} {overdue && 'Download a current copy before clearing browser data or switching devices.'}</p>;
}
