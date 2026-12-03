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
const profilePlugin={name:'material-stage-durations',enforce:'pre',transform(code,id){
  const names=Object.entries(stages).find(([file])=>id.endsWith(file))?.[1];if(!names)return;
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
