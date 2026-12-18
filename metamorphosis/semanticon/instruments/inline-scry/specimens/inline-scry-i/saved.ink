{
  "format": "mutable.chrysalis",
  "schema": 1,
  "kind": "document",
  "owner": "00329027-ce25-48e3-ab63-ec4454f41afb",
  "root": "00329027-ce25-48e3-ab63-ec4454f41afb",
  "rev": 11,
  "blocks": [
    {
      "id": "00329027-ce25-48e3-ab63-ec4454f41afb",
      "type": "core/document@1",
      "rev": 0,
      "data": {},
      "properties": []
    },
    {
      "id": "text",
      "type": "core/text@1",
      "rev": 11,
      "data": {
        "text": "The works of Leonardo da Vinci are remarkable. The second Florentine painter is recorded. Leonardo da Vinci visited Florence. A letter mentions the archivist. Café and Zoë. End  "
      },
      "properties": []
    }
  ],
  "relations": [
    {
      "id": "content",
      "kind": "owned",
      "role": "core/content@1",
      "subject": "00329027-ce25-48e3-ab63-ec4454f41afb",
      "object": {
        "owner": "00329027-ce25-48e3-ab63-ec4454f41afb",
        "id": "text"
      },
      "order": 0
    }
  ],
  "standoff": [
    {
      "id": "p1",
      "type": "mutable/bold@1",
      "value": true,
      "meta": {},
      "segments": [
        {
          "id": "s1",
          "block": "text",
          "anchor": {
            "kind": "range",
            "start": 4,
            "end": 34
          }
        }
      ]
    },
    {
      "id": "p2",
      "type": "mutable/italics@1",
      "value": true,
      "meta": {},
      "segments": [
        {
          "id": "s2",
          "block": "text",
          "anchor": {
            "kind": "range",
            "start": 148,
            "end": 157
          }
        }
      ]
    },
    {
      "id": "p3",
      "type": "mutable/entity-reference@1",
      "value": {
        "cabinet": "c52e95a9-8232-4a2a-8e7f-959fc04a7cf9",
        "namespace": "mutable/cabinet-knowledge@1",
        "family": "entities",
        "id": "498cf644-b556-4fb6-8ab6-8bc29ae79897"
      },
      "meta": {},
      "segments": [
        {
          "id": "s3",
          "block": "text",
          "anchor": {
            "kind": "range",
            "start": 13,
            "end": 30
          }
        }
      ]
    },
    {
      "id": "p4",
      "type": "mutable/entity-reference@1",
      "value": {
        "cabinet": "c52e95a9-8232-4a2a-8e7f-959fc04a7cf9",
        "namespace": "mutable/cabinet-knowledge@1",
        "family": "entities",
        "id": "498cf644-b556-4fb6-8ab6-8bc29ae79897"
      },
      "meta": {},
      "segments": [
        {
          "id": "s4",
          "block": "text",
          "anchor": {
            "kind": "range",
            "start": 58,
            "end": 76
          }
        }
      ]
    },
    {
      "id": "p5",
      "type": "mutable/entity-reference@1",
      "value": {
        "cabinet": "c52e95a9-8232-4a2a-8e7f-959fc04a7cf9",
        "namespace": "mutable/cabinet-knowledge@1",
        "family": "entities",
        "id": "498cf644-b556-4fb6-8ab6-8bc29ae79897"
      },
      "meta": {},
      "segments": [
        {
          "id": "s5",
          "block": "text",
          "anchor": {
            "kind": "range",
            "start": 90,
            "end": 107
          }
        }
      ]
    }
  ]
}
