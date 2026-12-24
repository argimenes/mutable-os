/** Experimental physical format choices, independent of the canonical logical
 * record grammar. One fixed profile is established per disposable Cabinet.
 * The incidence dictionary is rebuildable; packed record/receipt bytes are
 * authoritative. Glossary: ../../../ontology/glossary.md#concept-projection,
 * #concept-cabinet, #term-revision.
 */
import {applyPhysicalPolicy} from './physical-policy.mjs';
import {deflateRawSync,inflateRawSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const original=readFileSync(new URL('./substrate.sql',import.meta.url),'utf8');
export const profiles=Object.freeze({
  trace:{addresses:false,receipts:false,records:false},
  addresses:{addresses:true,receipts:false,records:false},
  receipts:{addresses:false,receipts:true,records:false},
  records:{addresses:false,receipts:false,records:true},
  // Disposable diagnostic stages. All use the same format-4 logical graph.
  orders:{addresses:true,receipts:true,records:true},
  values:{addresses:true,receipts:true,records:true,values:true},
  policy:{addresses:true,receipts:true,records:true,values:true,policy:true},
  compact:{addresses:true,receipts:true,records:true,values:true,policy:true,compact:true},
  combined:{addresses:true,receipts:true,records:true,values:true,policy:true,compact:true,commitKey:true},
});
const compactIncidences=`
-- Exact tokens are indexed once, including missing/foreign targets and typed
-- literal representations. Allocation history has no semantic significance.
CREATE TABLE facta_address_token (
  id INTEGER PRIMARY KEY,
  token TEXT NOT NULL UNIQUE
) STRICT;
CREATE TABLE facta_incidence_compact (
  record_id INTEGER NOT NULL REFERENCES facta_address_token(id),
  incidence_key TEXT NOT NULL,
  family TEXT NOT NULL,
  role_key TEXT NOT NULL,
  target_id INTEGER NOT NULL REFERENCES facta_address_token(id),
  authored_order INTEGER CHECK(authored_order IS NULL OR authored_order >= 0),
  source_revision INTEGER NOT NULL,
  native_sort_key TEXT,
  PRIMARY KEY(record_id,incidence_key)
) STRICT, WITHOUT ROWID;
CREATE INDEX facta_compact_inverse ON facta_incidence_compact(target_id,family,role_key,record_id);
CREATE INDEX facta_compact_role ON facta_incidence_compact(family,role_key,target_id,record_id);
CREATE INDEX facta_compact_forward ON facta_incidence_compact(record_id,family,role_key,authored_order,incidence_key);
-- Only native referents need exact canonical ordering before the small page.
-- Avoid sorting all matching marks or exposing arbitrary dictionary order.
CREATE INDEX facta_compact_source_order ON facta_incidence_compact(target_id,native_sort_key)
  WHERE family='native-mark' AND role_key='referent';
CREATE VIEW facta_incidence_index AS
  SELECT r.token AS record_key,i.incidence_key,i.family,i.role_key,t.token AS target_key,
         i.authored_order,i.source_revision
  FROM facta_incidence_compact i JOIN facta_address_token r ON r.id=i.record_id
  JOIN facta_address_token t ON t.id=i.target_id;
`;
/** Generate the one fixed schema for this ablation. Original table names and
 * canonical projections remain available to current callers via a read view. */
export function economySchema(profile){
  const flags=profiles[profile];
  if(!flags)throw Error('Unknown Economy I profile');
  let sql=original.replace('CHECK(format_version = 1)','CHECK(format_version = 4)');
  if(flags.records)sql=sql.replace('sexp TEXT NOT NULL CHECK(length(sexp) > 0)','sexp ANY NOT NULL CHECK(length(sexp) > 0)');
  if(flags.receipts)sql=sql.replace('request_sexp TEXT NOT NULL','request_sexp ANY NOT NULL').replace('result_sexp TEXT NOT NULL','result_sexp ANY NOT NULL,\n  result_digest TEXT NOT NULL CHECK(length(result_digest)=64)');
  if(flags.addresses)sql=sql.replace(/CREATE TABLE facta_incidence_index \([\s\S]*?CREATE INDEX facta_incidence_forward[^;]*;/,compactIncidences);
  return applyPhysicalPolicy(sql.replace('COMMIT;',`CREATE UNIQUE INDEX facta_native_binding ON facta_node_index(label) WHERE record_kind='document-binding';
  CREATE TABLE facta_format (
    singleton INTEGER PRIMARY KEY CHECK(singleton=1),
    profile TEXT NOT NULL CHECK(profile IN ('trace','addresses','receipts','records','orders','values','policy','compact','combined')),
    codec TEXT NOT NULL CHECK(codec='utf8-deflate-raw-sha256@1')
  ) STRICT;
  INSERT INTO facta_format VALUES (1,'${profile}','utf8-deflate-raw-sha256@1');
  COMMIT;`),flags);
}

const headerBytes=4+4+32;
const magic=Buffer.from('FEI1');
const checksum=bytes=>createHash('sha256').update(bytes).digest();
export const maxRecordBytes=16*1024*1024;
// Receipt replay uses the same bounded expression parser as record import.
export const maxReceiptBytes=16*1024*1024;
/** Pack exact canonical UTF-8 only when total bytes including the integrity
 * header are smaller. Level 1 is a candidate CPU/space tradeoff. The text
 * form remains valid for small or incompressible expressions. */
export function packText(text,enabled){
  if(!enabled||Buffer.byteLength(text)<256)return text;
  const bytes=Buffer.from(text,'utf8');
  const compressed=deflateRawSync(bytes,{level:1});
  if(compressed.length+headerBytes>=bytes.length)return text;
  const header=Buffer.alloc(headerBytes);
  magic.copy(header);
  header.writeUInt32BE(bytes.length,4);
  checksum(bytes).copy(header,8);
  return Buffer.concat([header,compressed]);
}
/** Decode a versioned canonical cell within its owner-specific byte ceiling.
 * Check declared length and original content hash before admitting syntax.
 * Unknown binary forms, corruption, and invalid UTF-8 refuse. */
/** When checking an authoritative row, the packed checksum and SQL digest
 * cover identical UTF-8 bytes. Compare both against one computed SHA. Reject
 * a BOM rather than silently dropping it during fatal UTF-8 decoding. */
export function unpackText(cell,maxBytes,expectedDigest){
  if(typeof cell==='string'){
    if(Buffer.byteLength(cell)>maxBytes)throw Error('Canonical text size limit');
    if(expectedDigest!==undefined && checksum(Buffer.from(cell)).toString('hex')!==expectedDigest)throw Error('Canonical digest mismatch');
    return cell;
  }
  if(!Buffer.isBuffer(cell)||cell.length<=headerBytes||!cell.subarray(0,4).equals(magic))
    throw Error('Unknown packed canonical codec');
  const length=cell.readUInt32BE(4);
  if(!length||length>maxBytes)throw Error('Packed canonical size limit');
  const bytes=inflateRawSync(cell.subarray(headerBytes),{maxOutputLength:length});
  const actual=checksum(bytes);
  if(bytes.length!==length||!actual.equals(cell.subarray(8,headerBytes)))throw Error('Packed canonical integrity mismatch');
  if(expectedDigest!==undefined && (actual.toString('hex')!==expectedDigest || bytes.subarray(0,3).equals(Buffer.from([239,187,191]))))throw Error('Canonical digest mismatch');
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}
