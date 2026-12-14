import { useState } from 'react';
import type { ZodType } from 'zod';

// Mount the owner with key={storageKey} when switching profiles or documents.
export function useDeviceSetting<T>(key: string, schema: ZodType<T>, initial: T) {
  function read() {
    try {
      const raw = localStorage.getItem(key);
      return { key, raw, data: raw === null ? initial : schema.parse(JSON.parse(raw)) };
    } catch { return { key, raw: undefined, data: initial }; }
  }
  const [record, setRecord] = useState(read);
  if (key !== record.key) setRecord(read());
  const [error, report] = useState('');
  function save(value: T) {
    try {
      const data = schema.parse(value);
      if (record.raw !== localStorage.getItem(key)) throw Error();
      const raw = JSON.stringify(data);
      localStorage.setItem(key, raw);
      setRecord({ key, raw, data });
      report('');
      return true;
    } catch {
      report('Could not save on this device. Check storage or reload if another tab changed this list.');
      return false;
    }
  }
  return [record.data, save, error] as const;
}
