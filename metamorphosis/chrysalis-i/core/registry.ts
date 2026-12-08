import type { AnnotationType, BlockType, Registry, Role } from '../sdk.ts';

function checkedKey(key: string) {
  if (typeof key !== 'string' || !/^[\w.-]+\/[\w.-]+@[1-9]\d*$/.test(key))
    throw Error('invalid type key');
  return key;
}
function copyRole(rule: Role) {
  if (
    !rule.name ||
    !rule.peer ||
    !['subject', 'object'].includes(rule.end) ||
    !['owned', 'reference'].includes(rule.kind) ||
    !Number.isSafeInteger(rule.min) ||
    rule.min < 0 ||
    !(rule.max === Infinity || Number.isSafeInteger(rule.max)) ||
    rule.max < rule.min
  )
    throw Error('invalid relationship declaration');
  return Object.freeze({ ...rule });
}
export function createRegistry(): Registry {
  const blocks = new Map<string, BlockType>();
  const annotations = new Map<string, AnnotationType>();
  return Object.freeze<Registry>({
    install(batch) {
      const keys = new Set<string>();
      function claim(key: string) {
        if (keys.has(checkedKey(key)) || blocks.has(key) || annotations.has(key))
          throw Error('duplicate type: ' + key);
        keys.add(key);
      }
      const nextBlocks = (batch.blocks ?? []).map((def) => {
        claim(def.key);
        if (def.validateData !== undefined && typeof def.validateData !== 'function')
          throw Error('invalid data validator');
        const roles = def.roles.map(copyRole);
        if (new Set(roles.map((r) => r.end + '/' + r.name)).size !== roles.length)
          throw Error('ambiguous role');
        const navigation = def.navigation;
        if (
          navigation &&
          (typeof navigation.enter !== 'function' ||
            typeof navigation.step !== 'function' ||
            (navigation.verticalTraversal !== undefined &&
              !['sequential', 'directional'].includes(navigation.verticalTraversal)))
        )
          throw Error('invalid navigation policy');
        for (const name of def.movableRoles ?? [])
          if (!roles.some((r) => r.name === name && r.end === 'subject' && r.kind === 'owned'))
            throw Error('movable role must declare owned children');
        return Object.freeze({
          key: def.key,
          navigation:
            navigation &&
            Object.freeze({
              enter: navigation.enter,
              step: navigation.step,
              verticalTraversal: navigation.verticalTraversal,
            }),
          movableRoles: Object.freeze([...(def.movableRoles ?? [])]),
          validateData: def.validateData,
          roles: Object.freeze(roles),
          capabilities: Object.freeze([...def.capabilities]),
        });
      });
      const nextAnnotations = (batch.annotations ?? []).map((def) => {
        claim(def.key);
        if (
          !def.label ||
          typeof def.includeStart !== 'boolean' ||
          typeof def.includeEnd !== 'boolean'
        )
          throw Error('invalid range policy');
        return Object.freeze({ ...def });
      });
      for (const def of nextBlocks) blocks.set(def.key, def);
      for (const def of nextAnnotations) annotations.set(def.key, def);
    },
    block(key) {
      const def = blocks.get(key);
      if (!def) throw Error('unknown block type: ' + key);
      return def;
    },
    annotation(key) {
      const def = annotations.get(key);
      if (!def) throw Error('unknown annotation type: ' + key);
      return def;
    },
  });
}
