import assert from 'node:assert/strict';
import path from 'node:path';
import {writeFile,readFile} from 'node:fs/promises';
export async function qualify({page,url,root,output,base}) {
  const file=path.join(root,'Bologna.scroll');
  Object.assign(base.surfaces[0],{x:235,y:50,width:595});
  await writeFile(file, JSON.stringify(base));
  await page.setViewportSize({width:1700,height:900});
  await page.goto(url+'?desktop');
  await page.locator('[data-desktop-application="scrollspace"]').dblclick();
  const shell=page.getByLabel('Scroll application',{exact:true});
  const btn=name=>shell.getByRole('button',{name,exact:true});
  await shell.getByRole('button',{name:/Bologna.scroll/}).click();
  await shell.locator('.reactive-standoff-flow').first().waitFor();
  const camera=shell.getByLabel('Space viewport');
  await camera.evaluate(el=>el.scrollTo(800,595));
  const shot=name=>shell.screenshot({path:path.join(output,name+'.png')});
  if(process.env.SCROLL_UI_BEFORE){await shot('00-before');return;}
}
