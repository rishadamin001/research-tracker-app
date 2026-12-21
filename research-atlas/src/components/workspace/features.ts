import { Compass, FileSearch, Users, PenLine, BookOpen, ShieldCheck, CalendarDays, Wrench } from 'lucide-react';

export const features = [
  { en: 'Find a topic', bn: 'বিষয় বাছুন', icon: Compass },
  { en: 'Find papers', bn: 'গবেষণাপত্র খুঁজুন', icon: FileSearch },
  { en: 'Find researchers', bn: 'গবেষক খুঁজুন', icon: Users },
  { en: 'Write a manuscript', bn: 'পাণ্ডুলিপি লিখুন', icon: PenLine },
  { en: 'Find journals', bn: 'জার্নাল খুঁজুন', icon: BookOpen },
  { en: 'Check a publication venue', bn: 'প্রকাশনার স্থান যাচাই করুন', icon: ShieldCheck },
  { en: 'Find conferences', bn: 'সম্মেলন খুঁজুন', icon: CalendarDays },
  { en: 'Research tools', bn: 'গবেষণার সরঞ্জাম', icon: Wrench },
] as const;
