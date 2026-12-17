# Ovid I · Stock Flint interaction specimen

**Design illustration.** The diagrams show the proposed arrangement and control focus. The accepted Classic reference supplies the native selection and Mustering Point motif. The stock Palette capture shows the actual Formatting and Alignment rows. The disposable host shows their existing independent button presentation. The docked Drawer is the constrained placement precedent. [Approved Classic reference](../../specifications/metamorphic-interface/reference/mutable-classic-approved.webp) · [Stock Palette](../palette-i/palette-stock.png) · [Disposable independent mount](../palette-i/palette-inline.png) · [Stock docked Drawer](../mutable-classic-i/annotation-drawer-docked.png)

~~~text
ATTACHED  ·  native text remains the source

  The correspondence reached [Florence] during the spring.
                             native selection

  Context Menu                  Palette
  ┌──────────────────────┐      ┌──────────────────────────────────┐
  │ Palette            › │──────│ Back              Detach Palette │
  │ References         › │      │ Formatting     B   I   U         │
  │ Insert             › │      │ Alignment      ⇤   ≡   ⇥         │
  └──────────────────────┘      └──────────────────────────────────┘

DETACHED  ·  one actionable Palette, same captured source

  Context Menu                    Current Flint pane's available position
  ┌──────────────────────┐        ┌─────────────────────────────────────┐
  │ Palette detached     │        │ Palette           Reattach Palette │
  │ References         › │        │ Formatting     B   I   U     Close │
  │ Insert             › │        │ Alignment      ⇤   ≡   ⇥           │
  └──────────────────────┘        └─────────────────────────────────────┘

  If ordinary outside navigation closes the menu, the detached panel
  can still act on the eligible original selection. Reattach is unavailable.

REATTACHED  ·  root retains its original Palette slot

  Context Menu                    Palette
  ┌──────────────────────┐        ┌──────────────────────────────────┐
  │ Palette            › │────────│ Back              Detach Palette │
  └──────────────────────┘        │ Formatting     B   I   U         │
                                   │ Alignment      ⇤   ≡   ⇥         │
                                   └──────────────────────────────────┘

DRAWER MUSTERING POINT  ·  separate stock witness

  The letter reached Florence│ before dawn.
                             •  measured caret, decorative point below it
              ┌──────────────────────────────┐
              │ Entity reference            │
              │ Annotation actions          │
              └──────────────────────────────┘

  Narrow or clipped: use the ordinary dock within the reading pane.
  Suppress the point whenever the measured anchor lacks safe clearance.
~~~

| Input | Visible and accessible result |
| --- | --- |
| Select native text, right-click inside it or press Shift+F10 | Open the existing contextual menu. Click Palette or use its normal keyboard reveal. Back or Escape condenses to its opener. |
| Choose **Detach Palette** | An independently mounted card stays in the originating Flint pane. The previous Palette child releases control. Focus goes to **Reattach Palette** if the old group held focus. The origin row can return focus to the detached card while still live. |
| Choose **Reattach Palette** or dismiss | Restore the original eligible child slot and target. Return focus to **Detach Palette** or the corresponding equivalent action. Escape inside the detached panel acts as Close and does not masquerade as Reattach. Display “Original menu closed” beside the unavailable return action after root withdrawal. |
| Choose one existing action | Buttons retain their authoritative labels and pressed indicators. Completing Bold or an admitted alignment closes the group and its own root when live. Use another explicit invocation for another command. Reveal, narrow placement, reduced motion and focus relocation apply the same capture rules. |
| Open **Annotations…** at a native caret | A small non-interactive point derived from the Drawer's current fragment relates the nearby Drawer to its source. The native caret and selection remain the actual inputs. It moves only with eligible occurrence geometry and disappears on docking or withdrawal. |

Use the existing warm paper and ivory surfaces, fine rules, quiet shadow, compact native controls and sage focus treatment under the active Classic variables. Keep any point or stem clear of text hit regions. Focusable actions retain their text or accessible name regardless of icon treatment. On a narrow pane wrap control groups in their original order and keep the heading commands available. Prevent an attached and detached action group from ever accepting input simultaneously. The specimen intentionally adds neither a drag handle nor permanent chrome. [Design limits and alternatives](design.md#decisions-and-bounded-future-qualification)

## Glossary

- [Occurrence](../../ontology/glossary.md#term-occurrence) identifies the mounted Text or instrument carrying a local effect.
- [Captured invocation](../../ontology/glossary.md#term-captured-invocation) describes one authorised source and revision, separately from any overlay.
- [Geometry demand](../../ontology/glossary.md#term-geometry-demand) supplies the existing Drawer's revision-bound caret fragments. The point in this illustration uses the projected viewport CSS-pixel fragment during the current Measure frame.
