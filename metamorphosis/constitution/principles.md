# Constitutional principles

The Phase II review establishes the following constitutional principles. Their motivation is recorded in the [Design Intent Records](design-intents.md). Their scope of approval and open consequences are recorded in the [decision register](../decisions/register.md).

| Human principle | Review witness |
|---|---|
| [Semantic Independence](design-intents.md#dir-001) | Turn off a style or switch to SVG. The authored meaning and target of a reference survive. |
| [Resource Independence](design-intents.md#dir-002) | Open one Document in a different host. Its identity survives and the host declares which workflows are available. |
| [Block Sovereignty](design-intents.md#dir-003) | A compatible general-purpose host presents a Spread through the Block's rendering machinery. |
| [Representational Independence](design-intents.md#dir-004) | Two occurrences can agree on a logical revision while employing different local editing and rendering structures. |
| [Locality](design-intents.md#dir-005) | Hold the edit and related visible material fixed, add unrelated Documents, and count work. |
| [Human Legibility](design-intents.md#dir-006) | Follow one accepted mutation, identify its owner and list which consumers can be affected. |

### Earlier principles and their application

| Principle | Consequence a reviewer can check |
|---|---|
| Same Thing. Many Forms. | Opening a second view of a Document preserves its resource identity. Each mounted occurrence can wrap, select and scroll independently. |
| Text, meaning and appearance have distinct lifetimes. | Two annotations may cross in the same passage. Changing a colour or hiding a projection leaves their authored endpoints and Entity references intact. |
| Preserve what users can do. | Explain what happens to a passage, a reference and a dirty tab across a host change before choosing the host implementation. |
| Make authorship legible. | Identify the owner of every persistent change, its Save destination and its Undo scope. Treat a temporary preview as session state. |
| Design for a human reader. | A reviewer can follow one edit from its owner to its published effects, identify the validation boundary and name who releases acquired state. |
| Earn common infrastructure. | Compare two concrete callers, the shared invariant, and a counterexample. Keep application-specific behaviour with the application. |
| Make uncertainty inspectable. | Propose a falsifiable example, compatibility fixture or measurement beside each consequential unresolved choice. |

The mandate establishes these design aims. The Atlas records the evidence and hypotheses that give them operational meaning. [Foundational directive](foundational-directive.md)
