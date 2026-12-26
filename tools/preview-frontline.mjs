import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {build} from 'esbuild';
import {frontlineWorld} from '../tests/fixtures/frontline-world.mjs';

// Serve the actual game UI locally with a fictional device-only world.
const root=path.resolve('public');
const offlineConfig={
  name:'offline-config',
  setup(builder){
    builder.onLoad({filter:/firebase-config\.json$/},()=>({loader:'json',contents:'{"enabled":false}'}));
  }
};
const bundle=await build({
  entryPoints:{app:'src/app.js','battle-estimate':'src/battle-estimate.worker.js'},
  outdir:'preview',bundle:true,format:'esm',target:'es2022',write:false,plugins:[offlineConfig]
});
const scripts=new Map(bundle.outputFiles.map(f=>['/'+path.basename(f.path),f.contents]));
const html=(await readFile(path.join(root,'index.html'),'utf8')).replace('</head>','<script src="./practice-seed.js"></script></head>');
const types={'.js':'text/javascript','.css':'text/css','.webp':'image/webp','.html':'text/html'};
const server=http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost'),name=decodeURIComponent(url.pathname);
    let body;
    if(name==='/'||name==='/index.html')body=html;
    else if(name==='/practice-seed.js'){
      const {world,uid}=frontlineWorld(Date.now());
      body=`if(!localStorage.getItem('samguk-online-practice-v1')){
        localStorage.setItem('samguk-online-practice-v1',${JSON.stringify(JSON.stringify(world))});
        localStorage.setItem('samguk-field:practice:practice:${uid}',JSON.stringify({news:{ids:[],at:${world.updatedAt-1}}}));
      }
      sessionStorage.setItem('samguk-online-practice-uid','${uid}');
      sessionStorage.setItem('samguk-online-mode','practice');`;
    }else if(scripts.has(name))body=scripts.get(name);
    else{
      const file=path.resolve(root,'.'+name);
      if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
      body=await readFile(file);
    }
    res.writeHead(200,{'Content-Type':(types[path.extname(name)]||'text/html')+(name.endsWith('.webp')?'':'; charset=utf-8'),'Cache-Control':'no-store'});
    res.end(body);
  }catch{res.writeHead(404).end();}
});
server.listen(Number(process.env.PORT||4195),'127.0.0.1',()=>console.log('내 전선 연습판 http://127.0.0.1:'+server.address().port));
