// @vitest-environment jsdom
import { createComputed, createRoot } from 'solid-js';
import { expect, it } from 'vitest';
import { occurrenceRecord } from './occurrence-record';

it('observes one occurrence through creation, updates and disposal without visiting unrelated rows', () => {
  const [rows, put] = occurrenceRecord<{offset:number}>();
  let reads = 0, current: number | undefined;
  const dispose = createRoot(end => {
    createComputed(() => { reads++; current = rows.active?.offset; });
    return end;
  });
  for (let i=0;i<1000;i++) put(String(i),{offset:i});
  expect(reads).toBe(1);
  put('active',{offset:2});
  expect(current).toBe(2);
  put('active',{offset:7});
  expect(current).toBe(7);
  put('active',undefined);
  expect(current).toBeUndefined();
  expect(Object.keys(rows)).toHaveLength(1000);
  dispose();
  put('active',{offset:42});
  expect(reads).toBe(4);
});
