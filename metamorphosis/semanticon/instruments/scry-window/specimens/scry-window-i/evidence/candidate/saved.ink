{
  "format": "mutable.chrysalis",
  "schema": 1,
  "kind": "document",
  "owner": "3c523506-e779-499c-afff-aca04b1efa3c",
  "root": "3c523506-e779-499c-afff-aca04b1efa3c",
  "rev": 9,
  "blocks": [
    {
      "id": "3c523506-e779-499c-afff-aca04b1efa3c",
      "type": "core/document@1",
      "rev": 0,
      "data": {},
      "properties": []
    },
    {
      "id": "text",
      "type": "core/text@1",
      "rev": 9,
      "data": {
        "text": "Correspondence\nA note for the Cabinet\n\nThe archivist writes that he waited through the storm.\nA later letter mentions Leonardo II. Café noir is offered.\nThe third letter identifies the collector. A page mentions the botanist.\nA fresh note credits the donor and the recipient together across a long sentence that wraps in this edition.\nThe final leaf describes the reader. The index names the witness."
      },
      "properties": []
    }
  ],
  "relations": [
    {
      "id": "content",
      "kind": "owned",
      "role": "core/content@1",
      "subject": "3c523506-e779-499c-afff-aca04b1efa3c",
      "object": {
        "owner": "3c523506-e779-499c-afff-aca04b1efa3c",
        "id": "text"
      },
      "order": 0
    }
  ],
  "standoff": [
    {
      "id": "p1",
      "type": "mutable/entity-reference@1",
      "value": {
        "cabinet": "e1370246-0986-418b-a7da-a9485551b72e",
        "namespace": "mutable/cabinet-knowledge@1",
        "family": "entities",
        "id": "76ed7849-2943-4b19-9442-7d61bfd77ec1"
      },
      "meta": {},
      "segments": [
        {
          "id": "s1",
          "block": "text",
          "anchor": {
            "kind": "range",
            "start": 212,
            "end": 224
          }
        }
      ]
    },
    {
      "id": "p2",
      "type": "mutable/entity-reference@1",
      "value": {
        "cabinet": "e1370246-0986-418b-a7da-a9485551b72e",
        "namespace": "mutable/cabinet-knowledge@1",
        "family": "entities",
        "id": "b93dc9ec-f1de-439c-a0f9-7a6c1ec15795"
      },
      "meta": {},
      "segments": [
        {
          "id": "s2",
          "block": "text",
          "anchor": {
            "kind": "range",
            "start": 118,
            "end": 129
          }
        }
      ]
    },
    {
      "id": "p3",
      "type": "mutable/entity-reference@1",
      "value": {
        "cabinet": "e1370246-0986-418b-a7da-a9485551b72e",
        "namespace": "mutable/cabinet-knowledge@1",
        "family": "entities",
        "id": "bba9f8e6-2d6d-4f5d-bf15-1a7d3b869d02"
      },
      "meta": {},
      "segments": [
        {
          "id": "s3",
          "block": "text",
          "anchor": {
            "kind": "range",
            "start": 360,
            "end": 370
          }
        }
      ]
    }
  ]
}
