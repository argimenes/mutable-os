/** Publisher-owned interface palette for paper and control surfaces. Reading
 * families and sizes remain the responsibility of each mounted edition.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) — a local reading within the themed interface.
 */
import type { ThemePackage } from '../themes.mts';
export const slate: ThemePackage = {
  id: 'studio/slate@1',
  title: 'Slate',
  api: 1,
  asset: {
    id: 'studio/slate-palette@1',
    scope: 'interface',
    colors: { paper: '#f3f7fa', ink: '#203345', surface: '#dce6ed', annotation: '#536f89', focus: '#035b96' },
  },
};
