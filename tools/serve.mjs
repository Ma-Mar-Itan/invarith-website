import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname,resolve,sep} from 'node:path'
import {origin} from '../src/layout.mjs'
const prefix=new URL(origin).pathname
const mime={'.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.css':'text/css','.js':'text/javascript','.html':'text/html','.xml':'application/xml','.pdf':'application/pdf'}
createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 if(path==='/'&&prefix!=='/')return res.writeHead(302,{Location:prefix}).end()
 const file=resolve('docs',path.slice(prefix.length)||'index.html')
 try{
  if(!path.startsWith(prefix)||!file.startsWith(resolve('docs')+sep)||!mime[extname(file)])throw Error()
  const data=await readFile(file)
  res.writeHead(200,{'Content-Type':mime[extname(file)]}).end(data)
 }catch{res.writeHead(404,{'Content-Type':'text/html'}).end(await readFile('docs/404.html'))}
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'+prefix))
