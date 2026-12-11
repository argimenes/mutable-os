# LER browser regression at c195ad7b

Real Chrome regression runs used a disposable Research Cabinet clone and temporary browser profiles. At the initial guarded candidate, the Research Cabinet workflow, explicit interpretation and both Flint/LER workload sizes exited with code 1. The 64-group run reported this diagnostic during the LER row focus action:

```text
Error: Unsupported capability argument; pass a record, array, Map, Set or AbortSignal
    at portableFailure
    at refuse
    at invoke
    at Object.value [as emphasise]
    at HTMLElement.emphasise [as onfocusin]
```

The exception array was expected to be empty. Its entries all reported the same refusal. The caller supplied the live Map iterator from the current LER row. The final candidate converts this one row's keys to property IDs before passing them through the checked port. The comparison retains the focused Browser work oracle that exposed the regression.

## Glossary

- [Bounded work](../../../ontology/glossary.md#term-bounded-work) — work measured as unrelated data grows.
