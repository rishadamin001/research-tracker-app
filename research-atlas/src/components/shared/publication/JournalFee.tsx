import {useGuided} from '@/components/guided/context';
import { External } from '@/components/shared/External';
import type { Paper } from '@/lib/model';
import { priceText } from './publication-price';

export function JournalFee({ fee }: { fee: Paper['journalFee'] }) {
  const {bn}=useGuided();
  return <div>
    <dt>{(bn?'লেখকের প্রকাশনা খরচ':'Author publication fee')}</dt>
    <dd>{fee ? <><strong>{priceText(fee.amount, fee.currency)}</strong> <small>{(bn?'উন্মুক্ত প্রকাশের তালিকাভুক্ত ফি':'Listed open access APC')}</small></> : (bn?'অজানা — প্রকাশকের কাছে জেনে নিন':'Unknown — verify with publisher')}</dd>
    {fee && <dd className="price-source">{fee.url ? <External href={fee.url}>{fee.source}</External> : fee.source}</dd>}
    {fee?.checkedAt && <dd className="muted">{(bn?'তথ্য সংগ্রহ':'Retrieved')} <time dateTime={fee.checkedAt}>{new Date(fee.checkedAt).toLocaleDateString()}</time> · {(bn?'বর্তমান শর্ত প্রকাশকের কাছে জেনে নিন':'confirm current options with publisher')}</dd>}
  </div>;
}
