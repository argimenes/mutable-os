// Generated from Semantex. Edit the source and regenerate.
import { For, Show } from 'solid-js';
import { AnnotationActionRow, AnnotationCommandButton, AnnotationDrawerSurface, AnnotationGlyph, AnnotationLabelStrip, AnnotationMarkLabel, AnnotationProviderGlyph, AnnotationSecondaryPanel, AnnotationSegmentChoices, AnnotationStatusRegion, AnnotationTypedFields } from "./annotation-drawer-views.js";
import type { AnnotationDrawerController } from "./annotation-drawer-contracts.mts";

export function AnnotationDrawer(props: { controller: AnnotationDrawerController }) {
  const controller = props.controller;
  return (
    <AnnotationDrawerSurface name={"Annotations"} placement={controller.placement}>
      <Show when={controller.hasMarks()}>
        <AnnotationLabelStrip name={"Annotations at caret"}>
          <For each={controller.marks()}>
            {scopeRow0 => <>
              <AnnotationMarkLabel presentation={scopeRow0.presentation} selected={scopeRow0.selected} onSelect={scopeRow0.select} />
            </>}
          </For>
          <AnnotationGlyph glyph={"close"} name={"Close annotations"} group={"close"} modifiedName={""} enabled={controller.canClose} onRun={controller.close} />
        </AnnotationLabelStrip>
        <AnnotationActionRow caption={controller.activeCaption} detail={controller.activeDetail}>
          <For each={controller.inlineActions()}>
            {scopeRow0 => <>
              <AnnotationProviderGlyph glyph={scopeRow0.glyph} name={scopeRow0.name} enabled={scopeRow0.enabled} onRun={scopeRow0.run} />
            </>}
          </For>
          <AnnotationGlyph glyph={"chevrons-left"} name={"Previous word"} group={"move"} modifiedName={""} enabled={controller.canMovePreviousWord} onRun={controller.movePreviousWord} />
          <AnnotationGlyph glyph={"chevron-left"} name={"Move earlier one character"} group={"move"} modifiedName={""} enabled={controller.canMoveEarlier} onRun={controller.moveEarlier} />
          <AnnotationGlyph glyph={"chevron-right"} name={"Move later one character"} group={"move"} modifiedName={""} enabled={controller.canMoveLater} onRun={controller.moveLater} />
          <AnnotationGlyph glyph={"chevrons-right"} name={"Next word"} group={"move"} modifiedName={""} enabled={controller.canMoveNextWord} onRun={controller.moveNextWord} />
          <Show when={controller.hasRangeExtentActions()}>
            <AnnotationGlyph glyph={"plus"} name={"Extend end"} group={"extent"} modifiedName={"Extend start"} enabled={controller.canExtend} onRun={controller.extend} />
            <AnnotationGlyph glyph={"minus"} name={"Shorten end"} group={"extent"} modifiedName={"Shorten start"} enabled={controller.canShorten} onRun={controller.shorten} />
          </Show>
          <AnnotationGlyph glyph={"ellipsis"} name={"Annotation actions"} group={"more"} modifiedName={""} enabled={controller.canShowMore} onRun={controller.toggleMore} />
        </AnnotationActionRow>
      </Show>
      <Show when={controller.empty()}>
        <AnnotationActionRow caption={controller.emptyCaption} detail={controller.emptyDetail}>
          <Show when={controller.canAddAnchor()}>
            <AnnotationGlyph glyph={"plus"} name={"Add anchor"} group={"primary"} modifiedName={""} enabled={controller.canAddAnchor} onRun={controller.addAnchor} />
          </Show>
          <AnnotationGlyph glyph={"close"} name={"Close annotations"} group={"close"} modifiedName={""} enabled={controller.canClose} onRun={controller.close} />
        </AnnotationActionRow>
      </Show>
      <Show when={controller.moreOpen()}>
        <AnnotationSecondaryPanel>
          <Show when={controller.hasRangeExtentActions()}>
            <AnnotationCommandButton label={"Extend start"} enabled={controller.canExtendStart} onRun={controller.extendStart} />
            <AnnotationCommandButton label={"Shorten start"} enabled={controller.canShortenStart} onRun={controller.shortenStart} />
          </Show>
          <AnnotationCommandButton label={"Edit precise boundaries"} enabled={controller.canEditExtent} onRun={controller.editExtent} />
          <AnnotationTypedFields fields={controller.fields} onEdit={controller.editField} onApply={controller.applyField} onCancel={controller.cancelField} />
          <Show when={controller.hasLinkedSegments()}>
            <AnnotationSegmentChoices segments={controller.segments} onSelect={controller.selectSegment} />
            <AnnotationCommandButton label={"Remove this segment"} enabled={controller.canRemoveSegment} onRun={controller.removeSegment} />
            <AnnotationCommandButton label={"Remove whole annotation\u2026"} enabled={controller.canRemoveAnnotation} onRun={controller.removeAnnotation} />
          </Show>
          <Show when={controller.singleSegment()}>
            <AnnotationCommandButton label={"Remove annotation"} enabled={controller.canRemoveAnnotation} onRun={controller.removeAnnotation} />
          </Show>
          <AnnotationCommandButton label={"Show in text"} enabled={controller.canReveal} onRun={controller.reveal} />
        </AnnotationSecondaryPanel>
      </Show>
      <AnnotationStatusRegion status={controller.feedback} />
    </AnnotationDrawerSurface>
  );
}
