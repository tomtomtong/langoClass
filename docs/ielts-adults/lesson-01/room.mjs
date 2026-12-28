// Prepare the local host lesson and its media together. No network or D1 writes.
import fs from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {validateLessonScript,lessonWarnings,ANALYSIS_BANKS} from '../../../lib/autoclass-script.mjs'

const target=resolve(process.argv[2]||'room-preview')
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const {voice,cast}=JSON.parse(fs.readFileSync('../voices.proposed.json'))
const lines=JSON.parse(fs.readFileSync('lines.json'))
const line=k=>lines[k][2]
const file=k=>'ielts-01-'+k+'.mp3'
const src=k=>'/uploads/autoclass/_media/'+file(k)
const media=target+'/uploads/autoclass/_media/'
fs.mkdirSync(media,{recursive:true})
const music=['theme','enter','reveal','done']
for(const k of music)fs.copyFileSync('audio/'+k+'.mp3',media+file(k))
function mix(name,keys){
 const chunks=[]
 for(const k of keys){
  if(chunks.length)chunks.push(Buffer.alloc(28800))
  chunks.push(execFileSync('ffmpeg',['-v','error','-i','audio/'+k+'.mp3','-ar','24000','-ac','1','-f','s16le','-']))
 }
 const input=Buffer.concat(chunks)
 execFileSync('ffmpeg',['-v','error','-y','-ar','24000','-ac','1','-f','s16le','-i','-','-b:a','128k',media+file(name)],{input})
 return {src:src(name),seconds:Math.ceil(input.length/48000)}
}
const ask=(q,ask,reveal,warmup=false)=>({kind:'ask',q,ask,reveal,seconds:30,...(warmup?{warmup:true,tommy:'side'}:{open:true})})
const quiz=(clip,intro,q,options,correct,reveal)=>({kind:'quiz',clip,intro,q,options,correct,line:options[correct],reveal,timeLimit:25,
 ask:q+' '+options.map((s,i)=>'ABC'[i]+'. '+s+'.').join(' ')})
const build=(title,say,pairs)=>({kind:'teach',layout:'build',title:[title],say,pairs:pairs.map(([home,sentence,say],i)=>({emoji:'0'+(i+1),home,sentence,say}))})
const analysis=Object.fromEntries(ANALYSIS_BANKS.map(k=>[k,[
 'Let’s look at the evidence.','Think about the order of events.','Which phrase helped you decide?'
]]))
const lesson={
 version:1,id:'ielts-adults-01',title:'Before the First Call',theme:'mist',visualStyle:'editorial-news',
 eyebrow:'Lango IELTS · Life & Work · Lesson 01',voice,cast,analysis,speakAnalysis:analysis,
 tutor:{enabled:true,language:'en',sttLanguage:'en',audience:'Adults practising IELTS speaking and listening. Use English throughout. Give specific suggestions without estimating bands.',
 leadIns:['Let’s take that question.','Here is a question about the lesson.','Let’s consider this one.'],
 leadOuts:['Let’s return to the interview.','Back to our example.','Let’s continue.']},
 audio:{bgm:{lobby:{src:src('theme'),trim:.55}},sfx:Object.fromEntries(music.slice(1).map(k=>[k,{src:src(k),volume:.5}])),
 credit:music.map(k=>({file:file(k),source:'Original opening theme and excerpts generated with OpenAI Sound for Life & Work',creator:'Lango · Sound',license:'Local pilot. Confirm distribution terms before publication.',downloaded:'2026-12-28'}))},
 intro:{title:['Before the','First Call'],sub:'Speaking Part 1 and listening for detail',say:[line('welcome')]},
 scenes:[
 ask('Where does your day begin?',line('hello'),'Thank you. Keep that routine in mind.',true),
 ask(line('question'),line('question'),'Keep that first answer in mind for later.'),
 quiz(mix('interview',['question','short','question','long']),line('listen'),'What did Dan do before the first call?',
 ['Finish a report','Meet his team','Make a booking'],0,'He finished a report. Time with the team came later.'),
 build('A closer look','Both answers were relevant. What made the second one clearer?',[
 ['Reason','I arrive early because the office is quiet.','A quiet office explains why he arrives early.'],
 ['Example','Yesterday I finished a report before the first call.',line('explain')]]),
 ask(line('question'),line('tip')+' '+line('question'),'Think of one difference between your answers.'),
 quiz(mix('handover',['ryan','chris','agree']),'Ryan and Chris are planning a workshop. Listen for what they agree to do first.',
 'What will they do first on Saturday?',['Check the microphones','Meet the technician','Put out the name cards'],2,
 'They will put out the name cards. The sound check has to wait for the technician.'),
 ask(line('transfer'),line('transfer'),'Which detail helped the listener picture that time?'),
 {...build('A fresh example','Consider this response.',[
 ['Direct answer','I concentrate best on the train.',line('model')],
 ['Your next step','Choose one adjustment for tomorrow.',line('goal')]]),tommy:'side',bgm:'lobby'},
 ask('What will you try next?','Would you give a clearer answer, a reason, or a personal example?','Keep that goal for tomorrow.'),
 {kind:'qa',title:'Ask Tommy',say:'What would you like to ask about developing an answer?',close:'Thank you. Let’s take one prompt away.',seconds:90,tommy:'bust'}
 ].map(s=>({tommy:'off',bgm:'silent',...s})),
 outro:{rows:[['01','Answer','the','question'],['02','Add','one','useful detail']],say:line('close'),bye:'What small habit makes your mornings easier?'}
}
const result=validateLessonScript(lesson)
if(!result.ok)throw Error(JSON.stringify(result.errors))
const warnings=lessonWarnings(result.script)
if(warnings.length)throw Error(JSON.stringify(warnings))
const out=JSON.stringify(lesson,null,2)+'\n'
for(const match of out.matchAll(/"\/uploads\/autoclass\/_media\/([^"]+)"/g))fs.accessSync(media+match[1])
fs.writeFileSync(target+'/'+lesson.id+'.json',out)
fs.writeFileSync('../../../autoclass-video/lessons/'+lesson.id+'.json',out)
console.log('Validated',lesson.id,lesson.scenes.length,'room scenes and',fs.readdirSync(media).length,'media files')
