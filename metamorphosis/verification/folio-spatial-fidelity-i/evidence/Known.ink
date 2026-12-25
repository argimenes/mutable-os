{
  "format": "mutable.chrysalis",
  "schema": 1,
  "kind": "document",
  "owner": "e5871f2e-7944-4097-8945-a05451c0c093",
  "root": "e5871f2e-7944-4097-8945-a05451c0c093",
  "rev": 3,
  "blocks": [
    {
      "id": "e5871f2e-7944-4097-8945-a05451c0c093",
      "type": "core/document@1",
      "rev": 0,
      "data": {},
      "properties": []
    },
    {
      "id": "7583fafa-28ff-4f42-a269-96352f27f5e1",
      "type": "folio/spread@1",
      "rev": 0,
      "data": {
        "version": 1,
        "original": "5379d4f3-1604-4e07-8528-4351f2295cce",
        "reconstruction": "ee873666-8270-4d47-a27f-86a1a561e791"
      },
      "properties": []
    },
    {
      "id": "5379d4f3-1604-4e07-8528-4351f2295cce",
      "type": "folio/leaf@1",
      "rev": 0,
      "data": {
        "purpose": "original"
      },
      "properties": []
    },
    {
      "id": "f09d051d-e8ea-439c-9050-3f301a58ea4d",
      "type": "folio/source@1",
      "rev": 0,
      "data": {
        "id": "f09d051d-e8ea-439c-9050-3f301a58ea4d",
        "path": "Folio-e5871f2e-7944-4097-8945-a05451c0c093/original.pdf",
        "domain": "e33fd05976ec590a279166f2d1c8834cedf065f13976b36bfb507d5e7b6dd364",
        "mime": "application/pdf",
        "count": 2
      },
      "properties": []
    },
    {
      "id": "ee873666-8270-4d47-a27f-86a1a561e791",
      "type": "folio/leaf@1",
      "rev": 0,
      "data": {
        "purpose": "reconstruction",
        "domain": "e33fd05976ec590a279166f2d1c8834cedf065f13976b36bfb507d5e7b6dd364",
        "pages": [
          {
            "id": "49eba136-4402-43a2-9b0f-5683c733ef61",
            "width": 480,
            "height": 550,
            "units": "pt",
            "frames": [
              {
                "id": "7f0fda2c-76cd-4897-8871-c5a822fb1ca4",
                "block": "30f6e9ac-cbe9-47e8-84fa-5215b32bc6dc",
                "range": "slice",
                "heading": false,
                "x": 294,
                "y": 286,
                "width": 150,
                "height": 32,
                "size": 12,
                "leading": 16,
                "family": "serif",
                "align": "left",
                "cut": 43
              }
            ]
          },
          {
            "id": "6df2f499-972a-442f-8ad6-aeade59510e2",
            "width": 480,
            "height": 550,
            "units": "pt",
            "frames": [
              {
                "id": "4f0e5caa-3139-4d5c-b700-5b6bfc7a7864",
                "block": "30f6e9ac-cbe9-47e8-84fa-5215b32bc6dc",
                "range": "slice",
                "heading": false,
                "x": 36,
                "y": 62,
                "width": 165,
                "height": 16,
                "size": 12,
                "leading": 16,
                "family": "serif",
                "align": "left"
              }
            ]
          }
        ]
      },
      "properties": []
    },
    {
      "id": "30f6e9ac-cbe9-47e8-84fa-5215b32bc6dc",
      "type": "core/text@1",
      "rev": 3,
      "data": {
        "text": "New Landucci noted the colours in his journal. On 𐌰 Landucci added a date."
      },
      "properties": []
    }
  ],
  "relations": [
    {
      "id": "6c88ad8f-9e99-4321-91fb-87758ba1b6c0",
      "kind": "owned",
      "role": "core/content@1",
      "subject": "e5871f2e-7944-4097-8945-a05451c0c093",
      "object": {
        "owner": "e5871f2e-7944-4097-8945-a05451c0c093",
        "id": "7583fafa-28ff-4f42-a269-96352f27f5e1"
      },
      "order": 0
    },
    {
      "id": "a46f9ffe-6e4d-45ca-aff8-7f93e0d94582",
      "kind": "owned",
      "role": "core/content@1",
      "subject": "7583fafa-28ff-4f42-a269-96352f27f5e1",
      "object": {
        "owner": "e5871f2e-7944-4097-8945-a05451c0c093",
        "id": "5379d4f3-1604-4e07-8528-4351f2295cce"
      },
      "order": 0
    },
    {
      "id": "290594f5-5daa-4afa-a37c-e356694e629d",
      "kind": "owned",
      "role": "core/content@1",
      "subject": "5379d4f3-1604-4e07-8528-4351f2295cce",
      "object": {
        "owner": "e5871f2e-7944-4097-8945-a05451c0c093",
        "id": "f09d051d-e8ea-439c-9050-3f301a58ea4d"
      },
      "order": 0
    },
    {
      "id": "c1e0640c-b2f6-4a63-b034-3bd004acf735",
      "kind": "owned",
      "role": "core/content@1",
      "subject": "7583fafa-28ff-4f42-a269-96352f27f5e1",
      "object": {
        "owner": "e5871f2e-7944-4097-8945-a05451c0c093",
        "id": "ee873666-8270-4d47-a27f-86a1a561e791"
      },
      "order": 1
    },
    {
      "id": "e81eb87f-7d05-40ec-b007-679f7ccb52ab",
      "kind": "owned",
      "role": "core/content@1",
      "subject": "ee873666-8270-4d47-a27f-86a1a561e791",
      "object": {
        "owner": "e5871f2e-7944-4097-8945-a05451c0c093",
        "id": "30f6e9ac-cbe9-47e8-84fa-5215b32bc6dc"
      },
      "order": 0
    }
  ],
  "standoff": [
    {
      "id": "d5b13840-cb74-4248-a1e7-c7c6bb20307c",
      "type": "core/italic@1",
      "value": true,
      "meta": {},
      "segments": [
        {
          "id": "e915d42e-7dd5-42c9-a383-7ea5a307815e",
          "block": "30f6e9ac-cbe9-47e8-84fa-5215b32bc6dc",
          "anchor": {
            "kind": "range",
            "start": 38,
            "end": 60
          }
        }
      ]
    }
  ]
}
