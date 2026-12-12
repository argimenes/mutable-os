# The intellectual history of Mutable

**Historical witness record, compiled 12 December 2026.** Source: the original architect's account in conversation on that date, and seven screenshots supplied by the architect of public Codex/Mutable-related posts dated 2020–2024. The developmental sequence below is the architect's retrospective account, not a commit chronology; dates are assigned only where the supplied witness gives them. The quoted posts retain their original wording (including informal usage). Other prose is an interpretive synthesis, not a verbatim quotation or a claim of priority over other projects. No external post URLs have been invented. The screenshot witnesses are supplied locally in [witnesses/](witnesses/).

Read with the [domain foundations](../ontology/domain-foundations.md) and [constitutional guidance](../constitution/semantic-triangulation.md). The purpose of this history is to preserve rationale and prevent semantic drift, not to require every historical experiment or ambition to be implemented now.

## 1. From facta to Mutability: the architect's account

1. **N-ary facta.** The earliest iteration of Codex OS comprised an array of JSON objects representing n-ary-style facts. The starting point was structured statements, not documents.
2. **A graph environment.** Discovering Neo4j led to transferring this model into a graph database. Graph knowledge was already independently meaningful before the introduction of text.
3. **Textual witnesses.** The architect wanted text to augment graph data and realised that annotations would sometimes overlap.
4. **Standoff.** A crude standoff property editor externalised markup from the text hierarchy. Annotated witnesses began in turn to populate the graph with Entities and Claim statements. The relationship became reciprocal, with Standoff as connective tissue.
5. **Knowledge worker's OS.** Under the influence of Roam Research, Codex expanded towards a knowledge worker's environment, embracing rich text and other media.
6. **Local-first, document-centric composition.** Arguments for local-first software, including independence from cloud infrastructure and cumbersome local servers, prompted a reconception of Codex as a document-centric environment internally composed of Blocks. The graph retained its own sovereignty.
7. **Mutability.** Following the logic of Blocks revealed the broader ambition of a compositional environment in which contexts, representations and roles may change. The Desktop, Documents, Applications and simple containers can be understood within one BlockGraph. This brought the project to Mutable as currently conceived.

The chronology is important because it explains why a document-centric environment is not necessarily document-dependent in its epistemology. The Document Domain and Graph Domain developed into sovereign worlds, not one authoritative world and its exhaustively derived search index. The Standoff Property makes their juxtaposition meaningful.

## 2. The evolution of graph knowledge

The architect's work annotating Landucci led from the translation of phrases into facta to concern with what the statements meant within the graph itself: their origins, scope and circumstances. The textual witness was already reachable through Standoff, but the researcher also needed to express the statement's relationships within the graph. An n-ary arrangement allows participants to perform roles in relation to the factum, including subject, object, historical source and context.

The architect did not regard Codex as a fact-verification system or an inventory restricted to objective truths. Lies, opinions, misunderstandings, fiction and disputed statements are all legitimate material. Their value may lie in what they reveal about a person, community, intention or moment, not in their correspondence to reality. A view of a field of facta can be a consensus or another interpretation. A data model that pre-filters those materials may foreclose the very inquiry the researcher wishes to conduct.

The Trait Statement emerged as a way to express classification freed from compulsory taxonomy and compulsory objective judgement. An illustrative example from the conversation is Landucci's attitude towards the Venetians as untrustworthy: the characterisation matters for what it may tell us about Landucci in Florence at that moment. Recording it does not endorse the judgement. This example is the architect's illustration, not a transcribed or independently verified quotation from Landucci.

## 3. From scholarly apparatus to citizen annotation

Codex was used in the Hildegard von Bingen Letters Project at Mainz. Over time the project evolved from a scholarly apparatus into a personal knowledge management environment. The aim is to make the instruments of annotation and semantic association available to ordinary people — *citizen annotators* — if they wish to use them, and to provide a delightful environment for organising knowledge meaningful to them. Rich scholarly context remains expressible without being universally obligatory.

## 4. Dated witnesses

The following excerpts are transcribed from the supplied screenshots. Full visible context is retained in the images. Reposts and duplicated screenshots are not counted as additional independent historical statements.

### 21 April 2020 — collaboration and freedom of interpretation

Mutable OS, replying in a discussion of SPEEDy ([witness 04](witnesses/04.webp)):

> We're digging into using Codex for collaboration across text corpora, whether it's individuals on a team, between humans and machine services, or between the same individual over a period of time.
>
> Embedded markup is tyranny of interpretation. Overlap is freedom.

theSherwood (@adamthesherwood), in the same exchange:

> Standoff properties seem to open up so many options that you could potentially have specialized applications/interfaces that all act on the same data and/or ecosystem.

Conor (@Conaw), responding to Sherwood's mention of SPEEDy:

> Very cool way of handling overlapping annotations without making system brittle, very curious about the linked list approach you're taking @codexeditor

These establish that overlapping annotation, collaboration across time and services, and the prospect of multiple interfaces were already being discussed in 2020. They do not establish that all such workflows were already implemented.

<a id="witness-2020-05-04"></a>

### 4 May 2020 — meanings free to roam; the experience of magic

Mutable OS ([witness 03](witnesses/03.webp)):

> Overlapping links and graph integration isn't enough.
>
> I want to work on texts that FEEL magical.

> Why do we let brackets get in the way?
>
> Whether &lt;angle&gt; brackets or [[square brackets]].
>
> Not only are they ugly and distracting they enforce a single meaning.
>
> Text should be WITHOUT markup.
>
> Meanings should be free to roam.

> Embedded markup is tyranny of interpretation.
>
> Overlapping links are freedom.

### 28 August and 30 September 2020 — interaction freedom

Mutable OS, 28 August ([witness 01](witnesses/01.webp)):

> Modal alerts are tyranny. 😉

Mutable OS, 30 September ([witness 03](witnesses/03.webp)):

> Mobile design is modal, and modal is tyranny of control flow ...

These are historical critiques of compulsory interaction constraints, not a blanket prohibition on every use of a modal interaction.

<a id="witness-2021-06-22"></a>

### 22 June 2021 — the future self and authorship

Mutable OS ([witness 02](witnesses/02.webp)):

> With standoff I can non-destructively annotate with others, with NLP services, & with my future self, & each annotation is connected to the creator.
>
> I believe that embedded markup is tyranny of interpretation and standoff is freedom. 😁

The future self is a collaborator across time. Lightweight contribution attribution is a longstanding motivation, not an inference from the advent of LLM agents. This is not by itself an argument for archival provenance or durable approval replay.

### 8 November 2021 — the single column and the outliner

Mutable OS ([witness 01](witnesses/01.webp)):

> We need text editors which allow you to do this.
>
> Reject the tyranny of the single column and the outliner ...

The referenced post is unavailable in the screenshot; its content is not reconstructed here.

### 22 December 2021 — wet clay rather than marble

Mutable OS ([witness 02](witnesses/02.webp)):

> Text editors have been confining your thoughts for decades, forcing you to chisel in marble when you wanted to sculpt in wet clay.
>
> Publish mode is a tyranny for free writing.

The quoted post in the screenshot, also by Mutable OS on 22 December:

> Let's put it this way: if you wanted to compose a sentence as a directed acyclic graph, to try out possibilities, paper is the natural medium.

The process of thinking need not conform to the presentation conventions of finished thought. This anticipates the ambition of Mutability without constituting an instruction to implement a DAG sentence editor.

### 21 May 2022 — markup in the graph

Mutable OS ([witness 01](witnesses/01.webp); repeated in [witness 05](witnesses/05.webp)):

> Markup should be freed from the tyranny of the file and the text block and dispersed into the graph.
>
> Only then can a text be truly distributed and networked.
>
> And queries over markup-in-the-graph will reveal latent connections that we can only dream of ...

### 22 May 2022 — the limits of embedded markup

Mutable OS, in a discussion of Markdown ([witness 06](witnesses/06.webp)):

> Embedded markup itself is a big part of the problem. It sets a limit on the possibilities of collaboration, for example, because of the difficulties for the parser of handling markup which overlaps.
>
> Markup like XML, HTML, and Markdown has a structural tyranny built in.

Patrick Durusau, 22 May 2022, responding to the 21 May post ([witness 07](witnesses/07.webp)), visible excerpt:

> "...tyranny of the file..." I like that! The resilience of the idea that file = document is amazing. At best it's a representation of a representation, possibly several layers deeper than that. The shallowness of one-tree in XML reflects such a believe. It should be, ...

The final part is truncated in the screenshot and is not inferred. The distinction between a file and a Document anticipates the 2026 clarification of the Document as an identifiable logical container.

### 29 February 2024 — the tyranny of data types

Mutable OS ([witness 07](witnesses/07.webp)):

> The thing that blows my mind is the implications of LLMs for data.
>
> LLMs don't store bits, bytes, strings, floats, arrays, schemas, tables, records, graphs, or ontologies.
>
> Not in the way that we, as coders, understand.
>
> LLMs free us from the tyranny of data types!

Read as a reflection on semantic representation and the constraints of explicit data models, not as a literal technical assertion that LLM implementations use no bits, numerical arrays or storage structures. Nor does the historical post authorise any particular LLM architecture in Mutable.

## 5. Interpretive synthesis, December 2026

The recurring critique of tyranny can be understood as resistance to premature or compulsory commitment to one representational structure. Standoff frees marks from a single hierarchy of interpretation; the n-ary statement frees knowledge from a forced binary shape; Traits free characterisation from compulsory taxonomic placement; Blocks free composition from a fixed application or visual form. These are philosophical affinities, not claims of technical equivalence.

The architect is not rejecting structure itself. XML can be an appropriate representation for Semantica; linear documents, hierarchies, taxonomies, typed records and formal scholarly practices can be useful. The problem is imposing one useful form on material whose nature exceeds that form. Engineering rigour should enable intellectual freedom rather than enforce an unexamined interpretation.

Three enduring expressions describe this ambition: *Same Thing. Many Faces.* (representational plurality), *the same mark in two different worlds* (Standoff), and *the deep integration of text and data* (the emergent possibilities of juxtaposition). The 2020 ambition that texts should feel magical and the later ambition of the citizen annotator belong beside the technical constitution.

The 2026 discussion of Semantic Triangulation connects this history with I. A. Richards' Multiple Definition. The point is to discover conceptual differences through questions from more than one perspective. Before rigorous engineering formalises an assumption, contributors must ensure that they understand the intended meaning. The history exists to inform that enquiry, not substitute for it.

## Glossary

[Standoff Property](../ontology/glossary.md#concept-standoff-property), [Block](../ontology/glossary.md#concept-block), [Document](../ontology/glossary.md#concept-document), [Claim](../ontology/glossary.md#concept-claim), [Trait](../ontology/glossary.md#concept-trait), [Entity](../ontology/glossary.md#concept-entity). Facta: the architect's term for statements, without admission conditional on truth. Citizen annotator: a person who elects to participate in annotation without being required to practise professional scholarship.
