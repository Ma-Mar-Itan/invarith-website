import {mkdirSync,writeFileSync,readFileSync,cpSync,existsSync,rmSync} from 'node:fs'
import {dirname} from 'node:path'
import {pages,origin,layout} from './src/layout.mjs'
import {home} from './src/home.mjs'
import {lab,research,recovery} from './src/pages.mjs'
import {collections} from './src/archive.mjs'

const archive=collections(JSON.parse(readFileSync('src/content.json','utf8')))
const templates=[{body:home(archive.recent)},{body:lab},{body:research(archive.related)},
 archive.index('research-log'),archive.index('white-papers'),archive.index('projects'),
 {body:recovery(false,''),noindex:true},{body:recovery(true,new URL(origin).pathname),noindex:true}]
const routes=pages.map(([file,title,description],i)=>({file,title,description,...templates[i]})).concat(archive.details)
const files=new Map(routes.map(r=>[r.file,layout(r)]))
const urls=routes.filter(r=>!r.noindex).map(r=>'<url><loc>'+origin+(r.file==='index.html'?'':r.file)+'</loc></url>')
files.set('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.join('\n')+'\n</urlset>\n')
files.set('.nojekyll','')
if(existsSync('docs/.nojekyll'))rmSync('docs',{recursive:true})
cpSync('public','docs',{recursive:true})
for(const [file,content] of files){
 mkdirSync(dirname('docs/'+file),{recursive:true})
 writeFileSync('docs/'+file,content)
}
console.log('Generated '+routes.length+' pages in docs/ for '+origin)
