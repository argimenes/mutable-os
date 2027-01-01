/**
 * Public contracts for application providers and desktop hosts. Storage keys name files,
 * Ref values name semantic Blocks, epochs distinguish resident instances and Window client
 * IDs distinguish presentations. Command providers receive a read context and produce
 * candidate primitives; the resource lease controls admission and ownership.
 *
 * Glossary
 * [Resource](../../ontology/glossary.md#term-resource) — actor’s lease on a resident Document.
 * [Epoch](../../ontology/glossary.md#term-epoch) — identity of one load.
 * [Revision](../../ontology/glossary.md#term-revision) — owner-wide version.
 * [Grant](../../ontology/glossary.md#term-grant) — permitted command action family.
 * [Binding](../../ontology/glossary.md#term-binding) — filename and token for compare-and-replace storage.
 * [Placement](../../ontology/glossary.md#term-placement) — Window, Application or Document occurrence in the shell.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Block-local position between Unicode scalars.
 */
import type {
  Assembly,
  Command,
  Editor,
  Move,
  Receipt,
  Ref,
  SegmentHit,
  SegmentQuery,
  SemanticCommand,
  Topology,
} from '../sdk.ts';
import type { AnySchema } from 'ajv';

/** Capture these fields together. Reopening the same filename may start a different epoch
 * even if its file revision is unchanged. */
export interface Version {
  /** Identity of this resident load. Reopening an owner can produce a different epoch at the same revision. */
  epoch: string;
  /** Document-wide revision observed when this command source was captured. */
  revision: number;
}
export interface SavedReceipt extends Receipt {
  /** Storage acknowledgement for the captured revision, including content confirmed by read-back. */
  durability: string;
}
export type Grant = 'structure' | 'save' | 'history' | 'edit';
/** Captured occurrence input. Directed anchor/head, hit and range boundaries are Block-
 * local scalar gaps; items carries selected sibling IDs in order. */
export interface InvocationInput {
  /** Optional fixed endpoint of the invoking selection, in scalar gaps from the target Block’s start. */
  anchor?: number;
  /** Optional moving endpoint in the same scalar coordinate space. It may precede the anchor. */
  head?: number;
  /** Optional scalar gap picked at the pointer or caret, used for point-specific commands. */
  hit?: number;
  /** Optional ordered list of selected sibling Block IDs for multi-item structural commands. */
  items?: readonly string[];
  /** Optional detached collection of Block-local scalar intervals supplied by a tool. */
  ranges?: readonly {
    /** Inclusive start scalar gap for one prepared interval. */
    start: number;
    /** Exclusive end scalar gap for the same interval. */
    end: number;
  }[];
}
/** Live read-only target queries available to a command provider during preparation.
 * Retained methods are lease-checked; they supply no mutation authority. */
export interface CommandState extends Pick<Topology, 'parent' | 'targets' | 'type'> {
  /** Root of the Document lease through which this command is being prepared. */
  readonly root: Ref;
  /** Read registered capability names for the given live Block reference. */
  capabilities(ref: Ref): readonly string[];
  /** Check whether the parent’s type permits structural edits in the named ownership role. */
  movable(ref: Ref, role: string): boolean;
  /** Get the scalar length of the target editor. A non-text target refuses this query. */
  length(): number;
  /** Read the half-open scalar interval from the context’s selected editor. A target without text refuses this query. */
  readRange(start: number, end: number): string;
  /** Get current Property images overlapping the scalar interval in the context’s selected editor. */
  intersect(start: number, end: number): ReturnType<Editor['intersect']>;

  /** Direct descriptors on the invocation target. Readable for structural and text Blocks alike. */
  blockProperties(): readonly import('../sdk.ts').BlockPropertyDescriptor[];

  /** Query identified segments and their shared headers in this target’s scalar coordinates. */
  queryStandoff(query: SegmentQuery): readonly SegmentHit[];

  /** Reference against which the command’s applicability and preparation are evaluated. */
  readonly target: Ref;
  /** Owner revision observed when this context snapshot was built. */
  readonly revision: number;
  /** Whether the owner had an inverse history entry when this snapshot was created. */
  readonly canUndo: boolean;
  /** Whether the owner had an undone entry available for forward replay. */
  readonly canRedo: boolean;
}
type CommandMetadata = {
  /** Unique versioned command identifier used for registration, discovery and dispatch. */
  key: string;
  /** JSON Schema that validates caller-supplied arguments before the provider prepares a primitive. */
  args: AnySchema;
  /** Human-facing discovery label; the registry uses the command key when omitted. */
  title?: string;
  /** Admissible target category. Defaults to text for edit commands and Document for other actions. */
  targetKind?: 'standoff.text' | 'document' | 'block';
  /** True when preparation needs the live read-only target state and captured invocation input. */
  contextual?: boolean;
  /** Enumerate explicit argument alternatives for an available command during discovery. */
  choices?(
    context: CommandState,
    input?: InvocationInput,
  ): readonly {
    /** Human-facing text that distinguishes this argument alternative. */
    label: string;
    /** Argument object to submit when the user selects this alternative. */
    args: object;
  }[];
  /** Return true to admit this candidate, false to mark it unavailable or a string explaining the refusal. */
  applicable?(context: CommandState, input?: InvocationInput): boolean | string;
};
/** Only a contextual registration receives Document state and invocation input during
 * preparation. All registrations produce a plan for later admission. */
type Preparation<A, P> =
  | {
      /** Selects whether preparation receives live target queries and captured invocation input. */
      contextual: true;
      /** Return a primitive under the registration’s declared grant. The registry rechecks the target and authority before installation. */
      prepare(args: A, state: CommandState, input?: InvocationInput): P;
    }
  | {
      /** Selects whether preparation receives live target queries and captured invocation input. */
      contextual?: false;
      /** Return a primitive under the registration’s declared grant. The registry rechecks the target and authority before installation. */
      prepare(args: A): P;
    };
/** A registered edit provider requests one semantic operation. The writer prepares
 * all participating Blocks, and the lease checks their edit grants before installation. */
export interface StandoffPlan {
  /** Route this prepared edit to the shared Standoff authority. */
  kind: 'standoff';
  /** Typed operation expressed in the target Document’s identity and scalar coordinate spaces. */
  command: SemanticCommand;
}
/** Author a whole-Block descriptor on the invocation target under its edit grant. */
export interface BlockPropertyPlan {
  /** Distinguishes this candidate from text-local or Standoff editing. */
  kind: 'blockProperty';
  /** Candidate in the target Block's direct descriptor scope. */
  command: import('../sdk.ts').BlockPropertyCommand;
}
/** Extensions prepare a primitive under their declared grant. Preparation sees
 * read-only context when contextual is enabled. The host checks arguments,
 * authority, target freshness and registration before admitting the result. */
export type CommandDefinition<A extends object> = CommandMetadata &
  (
    | ({
        /** Authority required for this family of prepared primitive, checked at discovery and dispatch. */
        action: 'edit';
      } & Preparation<
        A,
        | (Assembly & { /** One private caret insertion with approved native attribution. */ kind: 'restoreCopy' })
        | BlockPropertyPlan
        | StandoffPlan
        | Exclude<
            Command,
            {
              /** Writer operation selected by the prepared candidate. It must agree with the declared action. */
              kind: 'undo' | 'redo';
            }
          >
      >)
    | ({
        /** Authority required for this family of prepared primitive, checked at discovery and dispatch. */
        action: 'structure';
      } & Preparation<
        A,
        | (Move & {
            /** Writer operation selected by the prepared candidate. It must agree with the declared action. */
            kind: 'move';
          })
        | (Assembly & {
            /** Writer operation selected by the prepared candidate. It must agree with the declared action. */
            kind: 'assemble';
            /** Optional Block-local focus destination to restore after a structural commit succeeds. */
            focus?: {
              /** ID of the target Block within the command’s owner. */
              id: string;
              /** Collapsed caret position in Block-local scalar gaps after installation. */
              gap: number;
            };
          })
      >)
    | ({
        /** Authority required for this family of prepared primitive, checked at discovery and dispatch. */
        action: 'history';
      } & Preparation<
        A,
        Extract<
          Command,
          {
            /** Writer operation selected by the prepared candidate. It must agree with the declared action. */
            kind: 'undo' | 'redo';
          }
        >
      >)
    | ({
        /** Authority required for this family of prepared primitive, checked at discovery and dispatch. */
        action: 'save';
      } & Preparation<
        A,
        {
          /** Writer operation selected by the prepared candidate. It must agree with the declared action. */
          kind: 'save';
        }
      >)
  );
export interface CommandDescription {
  /** Category of target on which this command is eligible to operate. */
  targetKind: 'document' | 'standoff.text' | 'block';
  /** Human-facing label used when presenting this detached descriptor. */
  title: string;
  /** Versioned command identifier required for invocation. */
  key: string;
  /** Detached JSON Schema for the accepted invocation argument object. */
  args: AnySchema;
  /** Schema describing the receipt returned by a successful invocation. */
  result: AnySchema;
  /** Grant family the caller must hold before dispatch. */
  action: Grant;
  /** True when this target presently passes the discovery checks. Dispatch revalidates. */
  available: boolean;
}
/** Descriptive contributions belong to their contributor. Modalities choose discovery
 * surfaces; relationships point to other command keys. */
export interface Vocabulary {
  /** Alternative search or slash spellings contributed for this command. */
  aliases?: readonly string[];
  /** Discovery labels used for exact filtering and shared-tag relationships. */
  tags?: readonly string[];
  /** Grouping labels used for exact category filters. */
  categories?: readonly string[];
  /** Presentation channels through which the contribution exposes the command. */
  modalities?: readonly string[];
  /** Directional links to other registered commands, dropped from discovery if their target is withdrawn. */
  relations?: readonly {
    /** Whether the linked command is an opposite, alternative or prerequisite. */
    kind: 'antonym' | 'alternative' | 'prerequisite';
    /** Versioned command identifier at the far end of the link. */
    key: string;
  }[];
}
/** Combine exact tag/category/modality or relation filters with a case-insensitive
 * key/title/alias search. */
export interface DiscoveryQuery {
  /** Retain an independently revocable installation handle for a local surface. Omit for detached discovery. */
  bindRegistration?: boolean;
  /** Restrict candidates to contributions indexed for this presentation channel. */
  modality?: string;
  /** Case-insensitive substring matched against command key, title or aliases. */
  query?: string;
  /** Require this exact contributed tag. */
  tag?: string;
  /** Require this exact contributed category. */
  category?: string;
  /** Command key whose contributed tags form the comparison set. */
  sharesTags?: string;
  /** Restrict results to commands named by relationships from the given source. */
  related?: {
    /** Source command whose contributed relationships are examined. */
    key: string;
    /** Relationship category to follow from that source. */
    kind: 'antonym' | 'alternative' | 'prerequisite';
  };
}
/** Detached description at discovery time. Status may contain a provider refusal. Choices
 * supply explicit label/argument pairs for overlapping or ambiguous targets. */
export interface DiscoveredCommand
  extends Omit<CommandDescription, 'available'>,
    Required<Omit<Vocabulary, 'modalities'>> {
  /** Availability at discovery time. Unavailable entries may carry a provider’s reason. */
  status: string;
  /** Present only on request. Aborts when this exact executable registration is withdrawn. */
  registration?: AbortSignal;
  /** Identities of providers contributing the exposed descriptive vocabulary. */
  contributors: readonly string[];
  /** Optional detached alternatives produced only for an available command. */
  choices?: readonly {
    /** Human-facing label of this detached choice. */
    label: string;
    /** Explicit arguments to supply when invoking this choice. */
    args: object;
  }[];
}
/** Action owned by one running Application. The resource writer independently admits edits. */
export interface ApplicationOperation {
  /** Check the current contextual authority just before dispatch. */
  available?(): boolean;
  /** Enter the registered operation and return the provider's synchronous or asynchronous result. */
  run(): unknown;
}
/** Extension-facing catalogue of named actions that can be offered to an application user.
 * A definition checks arguments and prepares one primitive. A Resource checks the invoking
 * actor, target and version before routing that primitive to its writer or storage binding.
 * Removing a vocabulary contribution changes discovery independently of the executable.
 *
 * This editor extension installs an insertion at scalar gap zero.
 * @example
 * const withdraw = commands.register<{ value: string }>({
 *   key: 'example/insert@1', action: 'edit',
 *   args: argumentsOf({ value: { type: 'string' } }),
 *   prepare: ({ value }) => ({ kind: 'replace', start: 0, end: 0, text: value }),
 * });
 * // The host supplies the Resource and the signal for this mounted editor.
 * const invocation = captureInvocation(resource, resource.target, { anchor: 0, head: 0 }, signal);
 * try {
 *   invocation.invoke('example/insert@1', { value: 'Hello' });
 * } finally {
 *   withdraw();
 * }
 */
export interface CommandRegistry {
  /** Create an instance-local catalogue for lifecycle and UI actions. Resource mutation still uses Document dispatch. */
  applicationScope(): {
    /** Register one provider action and return its exact withdrawal. */
    register(key: string, action: ApplicationOperation): () => void;
    /** Resolve advisory applicability for input routing. */
    available(key:string):boolean;
    /** Recheck applicability and invoke within this instance only. */
    execute(key:string):unknown;
  };
  /** Install one executable definition and return its identity-specific withdrawal. A duplicate or invalid key fails. */
  register<A extends object>(definition: CommandDefinition<A>): () => void;
  /** Attach detached descriptive metadata from the named contributor to an existing key; return the withdrawal for this contribution. */
  contribute(owner: string, key: string, metadata: Vocabulary): () => void;
}
