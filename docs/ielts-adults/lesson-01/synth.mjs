import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const {voice,cast}=JSON.parse(fs.readFileSync('../voices.proposed.json'))
const voices={Tommy:voice.inworldVoiceId,...Object.fromEntries(cast.map(c=>[c.name,c.voice]))}
const lines=Object.entries(JSON.parse(fs.readFileSync('lines.json')))
fs.mkdirSync('audio',{recursive:true})
const log=fs.existsSync('takes.json')?JSON.parse(fs.readFileSync('takes.json')):{}
async function generate([key,[actor,direction,line]]){
 const body={text:'['+direction+'] '+line,voice:voices[actor],language:voice.language,model:'inworld-tts-2',sampleRate:24000,speakingRate:1,audioEncoding:'MP3'}
 if(!body.voice||!direction)throw Error(actor)
 const digest=createHash('sha256').update(JSON.stringify(body)).digest('hex')
 const path='audio/'+key+'.mp3'
 if(fs.existsSync(path)&&log[key]?.digest===digest)return
 const res=await fetch('https://newcms.lango.ai/api/router/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(100000)})
 if(!res.ok)throw Error(key+' '+res.status+' '+(await res.text()).slice(0,120))
 const data=await res.json()
 if(data.voice!==body.voice||data.model!==body.model||!data.audio.startsWith('data:audio/mpeg;base64,'))throw Error(key+' unexpected TTS result '+data.voice+' '+data.model+' '+data.audio?.slice(0,16))
 const bytes=Buffer.from(data.audio.split(',')[1],'base64')
 execFileSync('ffmpeg',['-v','error','-y','-i','pipe:0','-af','loudnorm=I=-18:TP=-2:LRA=7','-ar','24000','-ac','1','-b:a','112k',path],{input:bytes})
 log[key]={id:data.voice,model:data.model,digest}
 fs.writeFileSync('takes.json',JSON.stringify(log,null,2)+'\n')
 console.log(key,actor,bytes.length)
}
if(process.argv.includes('--probe'))await generate(lines[0])
else await Promise.all([0,1,2].map(async n=>{for(let i=n;i<lines.length;i+=3)await generate(lines[i])}))
