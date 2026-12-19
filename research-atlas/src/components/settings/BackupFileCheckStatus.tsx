import {useGuided} from '../guided/context';
import { useSyncExternalStore } from 'react';
import { backupCheckDateKey, readBackupDate, subscribeToBackupFileCheck } from '@/lib/backup-status-storage';

export function BackupFileCheckStatus({ showEmpty = true }: { showEmpty?: boolean } = {}) {
  const {bn,t}=useGuided();
  const date = useSyncExternalStore(subscribeToBackupFileCheck, () => readBackupDate(backupCheckDateKey), () => '');
  if (!date && !showEmpty) return null;
  return <p className="muted">{date ? <>{t("Last successful backup file check")} <time dateTime={date}>{new Date(date).toLocaleDateString(bn?'bn-BD':undefined)}</time>.</> : t('No backup file check is recorded in this browser.')}</p>;
}
