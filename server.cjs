const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const files = {'/':'index.html','/index.html':'index.html','/lightsDown.js':'lightsDown.js','/melody.wav':'melody.wav','/drums.wav':'drums.wav','/bass.wav':'bass.wav'};
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.wav':'audio/wav'};
http.createServer((req,res)=>{
  const file=files[req.url.split('?')[0]];
  if(!file){res.writeHead(404);res.end();return;}
  const target=path.join(__dirname,file);
  fs.stat(target,(error,stat)=>{
    if(error){res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':types[path.extname(file)],'Content-Length':stat.size});
    const stream=fs.createReadStream(target);stream.on('error',()=>res.destroy());stream.pipe(res);
  });
}).listen(8000,'127.0.0.1',()=>console.log('Apri http://127.0.0.1:8000'));
