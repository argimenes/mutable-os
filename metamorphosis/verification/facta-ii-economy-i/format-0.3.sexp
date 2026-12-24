; Facta II Economy I physical format proposal 0.3. External logical profile
; candidate-0.2.sexp is preserved. No production format adoption.
; Glossary: ../../ontology/glossary.md#concept-cabinet, #concept-projection,
; #term-revision, #term-checkpoint.
(facta-economy-format "0.3"
  (logical "Facta candidate 0.2" "record-v1" "facta-query@1")
  (persistent-format-version 2)
  (authoritative facta_meta facta_format facta_record facta_blob facta_receipt)
  (derived facta_address_token facta_incidence_compact facta_incidence_index
    facta_node_index facta_value_index facta_standoff_index facta_text_index
    facta_blob_ref_index facta_coverage_index)
  (profiles
    (trace no-address-interning no-receipt-packing no-record-packing)
    (addresses address-interning no-receipt-packing no-record-packing)
    (receipts no-address-interning receipt-packing no-record-packing)
    (records no-address-interning no-receipt-packing record-packing)
    (combined address-interning receipt-packing record-packing))
  (canonical-cell
    (plain exact-canonical-utf8-text)
    (packed
      (codec "utf8-deflate-raw-sha256@1")
      (header "FEI1" uint32-big-endian-original-byte-length original-sha256)
      (payload raw-deflate-level-1)
      (choice "at least 256 input bytes and strictly smaller including header")
      (bound "16 MiB decoded record or receipt expression")
      (integrity "validate header, bounded output, exact length, decoded SHA-256 and canonical syntax")))
  (receipt
    (match operation-id authority-key actor-key origin-key request-digest exact-original-request)
    (result "original result retained, verified logical digest in receipt-packing profile")
    (lifetime "retained independently of record changes; no expiry or payload GC"))
  (incidence
    (dictionary exact-canonical-token immutable-in-current-projection integer-surrogate)
    (record-id-and-target-id integer-surrogates)
    (incidence-identity exact-original-string) (family-and-role exact-original-string)
    (order authored-order-unchanged)
    (native-referent-order "partial exact textual order index")
    (lookup "read view and indexed token lookup; no dictionary insertion")
    (rebuild "remove all projection rows and dictionary; reconstruct from canonical records"))
  (native-checkpoint
    (current "full captured native wire through actual resolver")
    (retained "exact binding token and existing history acknowledgement")
    (economy-delta-status "boundary blocker; proposed private owner journal and capture protocol")))
