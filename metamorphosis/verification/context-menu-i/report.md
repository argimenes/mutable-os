# Context Menu I qualification

The candidate executable is `75a0d397d624beed43b1321e807c3f0816aefaaa`, built from the [accepted Vincent Price checkpoint](consolidation.md) at `50dd0656ad7d41b6b9a5f18cb63eeaa3b2de6416`. The original commission and its candidate assertions are archived verbatim. The adopted supplement preserves the three menu assertion IDs and adds the independently authorised note-retirement scenario. The requirements and qualification approvals are recorded in the [reciprocal response](review.smp). [Original commission](commission.smp) · [Original assertions](source-context-menu-i.xml) · [Adopted supplement](../../semantica/revisions/context-menu-i.xml)

| Witness | Observed |
| --- | --- |
| Flint | Right-click on an Ink Text Block offered the discovery-only Delete action. Shift+F10 on its selected text offered explicit Italicize followed by the discovered Delete action. Keyboard navigation and Enter applied the real native italic mark. Escape and the mark action returned focus to the Text occurrence. Undo used native history. |
| CARDex | The same menu showed one explicit Inspect action for a real Cabinet record. Escape returned focus to the invoking row. Choosing Inspect through the pointer opened the record with the exact expected durable ID. Clicking in the search field dismissed the menu. |
| Ordinary note retirement | The existing stock action refused the linked note. After explicit unlink the same action deleted it. Undo restored it, Redo removed it, and manual Save and reopen preserved the peer note and source text. [Remaining coupled retirement](../../semantica/deferred.md) |
| Typing during simultaneous Flint and CARDex use | One ordinary trusted keystroke updated the source text and was undone. During input and two subsequent frames, the observer counted zero menu mounts, zero unrelated CARDex row mutations and zero fetch/XHR service requests. The counts are observations for this workload. |

[Stock witness](../../chrysalis-i/qualification/context-menu-i/browser.mjs) · [Stock result](stock.json) · [Baseline failures](baseline.md) · [Suite commands and results](suites.txt)

## Public composition contract

The chosen abstraction is a collection of labelled actions with optional discovery. In a hybrid, explicit items keep their supplied order, with discovered items appended in discovery order. The first occurrence of an ID takes precedence. Registered Document commands may provide argument choices. The Ink contribution uses the SDK's existing versioned dispatch and contextual discovery. The CARDex row uses its captured Knowledge identity and ordinary, independently admitted inspection. [Instrument and discovery adapter](../../chrysalis-i/mutable/providers/context-menu.mts) · [Flint capture](../../chrysalis-i/mutable/providers/flint-context-menu.mts) · [CARDex row adapter](../../chrysalis-i/mutable/cardex.mjs)

An independently installed Application can borrow the same provider. In this example, the caller's reader and focus callback already belong to one exact row occurrence.

```ts
import { contextMenu, contextMenuPoint } from '@metamorphosis/chrysalis-i1/instruments/context-menu';

const menu = contextMenu.read(context, rowLifetime);
const handled = menu?.show({
  point: contextMenuPoint(event, row),
  items: [{ id: 'catalogue/inspect', label: 'Inspect record', run: inspectCapturedRecord }],
  restoreFocus: restoreRowFocus,
  reportFailure: showNotice,
});
if (handled) event.preventDefault();
```

Use the same request with `discover` for capability discovery or supply both fields for a hybrid. The Desktop owns the provider and consumer lifetimes. The browser popover owns its transient focus and bindings. The command or reader still decides whether it can act. Existing I4 evidence covers stale Document revisions and command withdrawal. [I4 witness](../../chrysalis-i/I4.md)

## Source inspection and limits

The menu can be debugged at composition, then at `item.run()` for dispatch and `dismiss` for release. The popup holds actions and focus only until dismissal, supersession or source retirement. The Flint gesture binds to the exact native surface and reuses its scalar selection and pointer geometry. It checks the key before doing selection or registry work. Opening the menu reads no file or snapshot and performs no authored mutation. CARDex replaces its row lifetime when a search publishes replacement rows or when its pane leaves that listing. The native lease still revalidates grant and version at the edit boundary.

Note preparation checks the typed, live header inventory only for an explicit structural operation inside a note edge. A linked note fails before an Assembly is produced. The command state exposes the same type-indexed read as the existing lease, without introducing a writer, index or Core capability. The existing writer keeps the structural admission, history and publication sequence. [Ink retirement](../../chrysalis-i/extensions/ink-repertoire-commands.mts) · [Lease admission](../../chrysalis-i/application/lease.mts)

The qualified stock gestures are Text Block and selection in Flint and a result row in CARDex. Advanced historical submenu and argument-form behaviour, cards outside the result list, and other browser platforms remain outside this evidence. Ghost Text stays preservation-only. Edge-container deletion and coupled retirement remain held, with explicit unlink available for the ordinary note path. Independent architectural review is pending.

## Glossary

- [Invocation](../../ontology/glossary.md#term-invocation) — versioned command request tied to its invoking occurrence.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted presentation with its own lifetime.
- [Bounded-work check](../../ontology/glossary.md#term-bounded-work) — counts work caused by a workload, including work on unrelated records.
