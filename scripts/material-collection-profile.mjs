// Qualification build only. Named stages are inclusive and may overlap.
// The installed application's bundles have no counters or performance hooks.
import ts from 'typescript';
import {build} from 'vite';
import {readdir,access} from 'node:fs/promises';
import path from 'node:path';
import express from 'express';

const stages={
  '/persistence/native-resource.ts':['parseNativeEnvelope','decodeNative','admitNativeWithResource'],
  '/persistence/native-session.ts':['bind','openResource'],
  '/block-tree/projection.ts':['build'],
  '/scrollspace/populated.tsx':['naturalHeight','capacity'],
  '/scrollspace/edge-tab-inventory.ts':['readTabInventory'],
  '/scrollspace/material-edge.tsx':['MaterialTabs','RolledEdge'],
  '/rendering/standoff-editor-view.tsx':['StandoffEditorView','NativeStandoffEditorView'],
  '/rendering/standoff-styles.ts':['compileCellStyleRuns','standoffSvgStyles'],
  '/solid-js/dist/solid.js':['createComputation']
};
if(process.env.NATIVE_ADMISSION_AUDIT==='1') Object.assign(stages,{
  '/solid-js/dist/solid.js':process.env.NATIVE_ADMISSION_REACTIVITY?['createComputation','runComputation']:['createComputation'],
  '/block-tree/repository.ts':['validateRepository','deriveLocations','planChangedRecords','snapshot','rebuildReferences'],
  '/block-tree/resource-registration.ts':['validateResourceRegistrations','resourceOwnership'],
  '/block-tree/undo-storage.ts':['store'],
  '/history/durable-core.ts':['resourceToRepository'],
  '/history/stage-c-gates/resource.ts':['validateResource'],
  '/history/stage-c-gates/portable.ts':['decodeGateDocument'],
  '/persistence/native-resource.ts':[...stages['/persistence/native-resource.ts'],'validateNativeOwnership','captureNative'],
  '/persistence/native-session.ts':[...stages['/persistence/native-session.ts'],'checkSelected','bank']
});
const profilePlugin={name:'material-stage-durations',enforce:'pre',transform(code,id){
  const names=Object.entries(stages).find(([file])=>id.endsWith(file))?.[1];if(!names)return;
  if(process.env.NATIVE_ADMISSION_AUDIT==='1' && id.endsWith('/persistence/native-session.ts')){
    const site='data.resourceId,undefined,expected?.backgroundAdmission';
    if(!code.includes(site))throw Error('Native admission instrumentation site changed');
    code=code.replace(site,'data.resourceId,globalThis.admissionTimings,expected?.backgroundAdmission');
  }
  if(process.env.NATIVE_ADMISSION_DETAIL && id.endsWith('/history/stage-c-gates/portable.ts')){
    const mark=name=>"if(timings){timings['detail."+name+"']=performance.now()-auditMark;auditMark=performance.now();}";
    const first='  assertPortableJson(document);';
    const start=code.indexOf(first,code.indexOf('export function decodeGateDocument'));
    if(start<0)throw Error('Missing portable decoder probe site');
    let tail=code.slice(start);
    for(const [needle,replacement] of [
      [first,'let auditMark=performance.now();'+first+mark('portableJson')],
      ['  const contents:',mark('compactEligibility')+'  const contents:'],
      ['  const edge =',mark('identityAndProperties')+'  const edge ='],
      ["  stage('canonicalConstruction');",mark('recordAndEdgeConstruction')+"  stage('canonicalConstruction');"]
    ]){if(!tail.includes(needle))throw Error(needle);tail=tail.replace(needle,replacement);}
    code=code.slice(0,start)+tail;
  }
  if(process.env.NATIVE_ADMISSION_DETAIL && id.endsWith('/persistence/native-resource.ts')){
    for(const [needle,extra] of [
      ['  const workspace = before.contents','let auditMark=performance.now();'],
      ['  const ids = new Set(Object.values(before.contents)',"if(timings){timings['detail.bankAndResourceIdentity']=performance.now()-auditMark;auditMark=performance.now();}"],
      ['  const bindings = [];',"if(timings){timings['detail.collisionsAndCombinedTables']=performance.now()-auditMark;auditMark=performance.now();}"],
      ["  stage('identityAndBindings');","if(timings)timings['detail.externalBindings']=performance.now()-auditMark;"]
    ]){if(!code.includes(needle))throw Error(needle);code=code.replace(needle,extra+needle);}
  }
  const tree=ts.createSourceFile(id,code,ts.ScriptTarget.Latest,true,id.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
  const inserts=[];
  function visit(n) {
    const name=n.name?.getText(tree) ?? (ts.isArrowFunction(n)?n.parent.name?.getText(tree):undefined);
    if(names.includes(name) && n.body && ts.isBlock(n.body)){
      inserts.push([n.body.getStart(tree)+1,'const _profile=globalThis.materialStages;const _start=_profile?performance.now():0;try{'],
        [n.body.end-1,'}finally{if(_profile){const r=_profile['+JSON.stringify(name)+']??= {calls:0,ms:0};r.calls++;r.ms+=performance.now()-_start;}}']);
    }
    ts.forEachChild(n,visit);
  }
  visit(tree);for(const [pos,fragment] of inserts.sort((a,b)=>b[0]-a[0]))code=code.slice(0,pos)+fragment+code.slice(pos);
  return {code,map:null};
}};

export async function productionProof(entry,dir) {
  const reuse=process.env.MATERIAL_BUILD && await access(path.join(dir,'proof.js')).then(()=>true,()=>false);
  if(!reuse) await build({base:'/__material-assets/',publicDir:false,logLevel:'error',
    plugins:[{name:'collection-proof-entry',configResolved(config){config.build.rollupOptions.input={proof:'/space-proof.js'};},resolveId:id=>id==='/space-proof.js'?'\0collection-proof':undefined,
      load:id=>id==='\0collection-proof'?entry:undefined},profilePlugin],
    build:{target:'esnext',sourcemap:false,outDir:dir,cssCodeSplit:false,rollupOptions:{input:{proof:'/space-proof.js'},
      output:{entryFileNames:'[name].js'}}}});
  const css=(await readdir(path.join(dir,'assets'))).filter(n=>n.endsWith('.css')).map(n=>'<link rel="stylesheet" href="/__material-assets/assets/'+n+'">').join('');
  const app=express();app.use('/__material-assets',express.static(dir));
  app.get('/__space',(_req,res)=>res.send('<!doctype html>'+css+'<main class="workspace-demo workspace-demo--canonical" data-window-work-area></main><script type="module" src="/__material-assets/proof.js"></script>'));
  return app;
}
