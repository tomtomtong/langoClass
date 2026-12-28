import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
const target=resolve(process.argv[2]||'Before-the-First-Call.html')
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=p=>fs.readFileSync(p,'utf8')
const json=p=>JSON.parse(read(p))
const uri=(p,m)=>'data:'+m+';base64,'+fs.readFileSync(p).toString('base64')
const lines=json('lines.json'),takes=json('takes.json'), {voice,cast}=json('../voices.proposed.json')
const media={},poses={}
for(const [k,[who,direction,line]] of Object.entries(lines)){
 const id=who==='Tommy'?voice.inworldVoiceId:cast.find(c=>c.name===who).voice
 const body={text:'['+direction+'] '+line,voice:id,language:voice.language,model:'inworld-tts-2',sampleRate:24000,speakingRate:1,audioEncoding:'MP3'}
 if(takes[k].id!==id||takes[k].digest!==createHash('sha256').update(JSON.stringify(body)).digest('hex'))throw Error('Stale take: '+k)
}
for(const k of [...Object.keys(lines),'theme','enter','done','reveal'])media[k]=uri('audio/'+k+'.mp3','audio/mpeg')
for(const name of ['Tommy','TommySuit','JessicaSuit','Dan','RyanSuit','Chris']){
 const outfit=name.endsWith('Suit')?'suit':'smart-casual'
 poses[name]=uri('../../../public/assets/autoclass/story-poses/workplace/'+outfit+'/'+name.replace('Suit','').toLowerCase()+'.webp','image/webp')
}
const html=read('lesson.html').replace('/*DATA*/',()=>JSON.stringify({lines,media,poses}).replaceAll('<','\\u003c')).replace('/*STYLE*/',()=>read('style.css')).replace('/*PLAYER*/',()=>read('player.js'))
fs.writeFileSync(target,html)
console.log(target,fs.statSync(target).size)
