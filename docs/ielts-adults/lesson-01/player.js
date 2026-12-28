'use strict'
const $=s=>document.querySelector(s), page=$('#page'), menu=$('dialog')
const names=['Before the First Call','Your morning','First interview','Two answers','Listen for detail','A closer look','Second interview','A change of plan','A fresh question','Your next step','Ask Tommy','Take it with you']
const scripts=[[],['welcome','hello'],['question'],['listen','short','long'],['long'],['explain','tip'],['question'],['ryan','chris','agree'],['transfer'],['model','goal'],[],['close']]
const roles={Tommy:'Coach',Jessica:'Interviewer',Dan:'Candidate',Ryan:'Project lead',Chris:'Researcher'}
const checks={
 4:{question:'What did Dan manage to do before the first call?',options:['Finish a report','Meet his team','Make a booking'],answer:0,
 evidence:'He finished a report before the call. Spending time with his team came later. He never mentions a booking.'},
 7:{question:'What will they do first on Saturday?',options:['Check the microphones','Meet the technician','Put out the name cards'],answer:2,
 evidence:'Ryan suggests a sound check, but the technician arrives at 8.30. Chris suggests setting out the name cards first, and Ryan agrees.'}
}
const goals=['Give a more direct answer','Explain why it matters','Add one specific example']
const questions=['How much should I say?','What if I don’t have a job?','Do I need to use “because”?']
const answers={}, heard={}, picks={}, submitted={}
const sound=new Audio()
let step=0,music=true,rec=null,requesting=false,serial=0,active='',queue=[],onFinish=null,elapsed,mode='',paused=false
const speakSteps=[1,2,6,8]
const words=k=>lines[k][2]
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const button=(id,label,cls='',disabled=false)=>`<button id="${id}" class="${cls}" ${disabled?'disabled':''}>${label}</button>`
const art=(name,action=1,suit=false)=>`<div class="portrait" data-name="${name}" style="background-image:url(${poses[name+(suit?'Suit':'')]});background-position:${action*20}% 0" role="img" aria-label="${name}"></div>`
const scene=(actors,extra='',duo=false)=>`<div class="view ${duo?'duo':''}">${$('#window').innerHTML}${actors}${extra}</div>`
const calendar=`<div class="calendar"><small>THURSDAY</small>08.00</div>`
const portraits=[null,()=>art('Tommy',0),()=>art('Jessica',3,true),()=>art('Dan',2),null,null,()=>art('Jessica',1,true),()=>art('Ryan',4,true)+art('Chris',3),()=>art('Jessica',2,true),()=>art('Tommy',4),()=>art('Tommy',2),()=>art('Tommy',5,true)]
function annotated(){
 return `<blockquote> I usually get to the office early <mark>because it’s quiet.</mark> <mark>Yesterday I finished a report before the first call,</mark> so I could spend the rest of the morning with my team.</blockquote>
 <div class="stack"><p><b>Reason</b> &nbsp; Why early? The office is quiet.</p><p><b>Example</b> &nbsp; What actually happened? Dan finished a report.</p></div>
 <div class="box">Think of a recent morning. What was one thing you got done? Take that detail into your next answer.</div>`
}
function choices(list,locked=false,right=-1){
 return `<div class="options">${list.map((x,i)=>`<button data-choice="${i}" aria-pressed="${picks[step]===i}" class="${right===i?'correct':right>=0&&picks[step]===i?'chosen':''}" ${locked?'disabled':''}><span class="letter">${'ABC'[i]}</span>${x}</button>`).join('')}</div>`
}
function listen(){
 const q=checks[step],sent=submitted[step]
 return `<h2>${q.question}</h2>
 <p>${step===4?'Listen to Dan’s longer answer.':'Ryan and Chris are getting ready for a workshop.'} ${sent?'You can now listen again.':'Play the recording once. Choose the answer you hear.'}</p>
 ${choices(q.options,!!sent||!heard[step],sent?q.answer:-1)}
 ${sent?`<div class="box" role="status"><strong>${picks[step]===q.answer?'Correct.':'The correct answer is '+ 'ABC'[q.answer]+'.'}</strong> ${q.evidence}</div>
 <details><summary>View transcript</summary>${scripts[step].map(k=>`<p><b>${lines[k][0]}</b> &nbsp; ${words(k)}</p>`).join('')}</details>`
 :button('submit','Submit answer','primary',picks[step]==null||!heard[step])}`
}
function replayAnswer(i,label){
 const a=answers[i]
 return `<div class="stack"><strong>${label}</strong>${a?.url?`<button data-replay="${i}">Play my recording</button>`:a?.note?`<p style="overflow-wrap:anywhere">${safe(a.note)}</p>`:a?.spoken?'<p class="sub">Practised aloud</p>':'<p class="sub">No attempt saved.</p>'}</div>`
}
function response(){
 const a=answers[step]??={},warm=step===1
 return `<h2>${warm?'Where does your day begin?':words(scripts[step][0])}</h2>
 ${warm?`<p>Choose a routine. Say hello, give your first name and describe where you start your day.</p>${choices(['At work','At a place of study','At home or elsewhere'])}`:
 `<p>${step===2?'Give your first answer in your own words.':step===6?'Answer again. Add a reason or an example from a real morning.':'Try the same skill with a new topic. Give a time and explain why it works for you.'} Aim for 15–25 seconds.</p>`}
 <div class="controls">${button('record',a.url?'Record again':'Record','primary')}${a.url?`<button data-replay="${step}">Play back</button>`:''}${button('aloud','I practised aloud')}</div>
 <div class="note" id="status" role="status">${a.url?'Recording saved for this session.':a.spoken?'Practice complete.':a.note?'Notes saved for this session.':'Record up to 30 seconds. Audio and notes stay on this page until you leave.'}</div>
 <details ${a.note?'open':''}><summary>Write an answer instead</summary><textarea rows="3" maxlength="700" aria-label="Your answer" placeholder="Type your answer here…">${safe(a.note||'')}</textarea>${button('saveNote','Save answer','',!a.note?.trim())}</details>
 ${step===6&&a.done?`<details open><summary>Compare your two attempts</summary><div class="stack">${replayAnswer(2,'First answer')}${replayAnswer(6,'Second answer')}<p>What can a listener picture now that they couldn’t picture before?</p></div></details>`:''}`
}
function content(){
 if(speakSteps.includes(step))return response()
 if(checks[step])return listen()
 if(step===3)return `<h2>Which answer gives you a clearer picture?</h2><p>Hear both versions before you decide.</p>${choices(['The first answer','The second answer'],!heard[3])}
 ${picks[3]!=null?`<div class="box"><strong>${picks[3]===0?'The first is direct.':'The second gives more context.'}</strong> Both answer the question. The second explains why Dan likes an early start. Listen again for the detail that makes it personal.</div>`:''}`
 if(step===5)return '<h2>Make the morning visible.</h2>'+annotated()
 if(step===9)return `<h2>What would you change?</h2><p>Compare your response with this example.</p><blockquote>I concentrate best on the train. Yesterday I read a whole chapter before I reached my stop.</blockquote>
 ${replayAnswer(8,'Your answer')}<p>Choose one goal for tomorrow.</p>${choices(goals)}`
 if(step===10)return `<h2>Ask Tommy</h2><p>Choose a question to hear a short coaching tip.</p>${choices(questions)}
 ${picks[10]!=null?`<div class="box">${words('faq'+(picks[10]+1))}</div>`:''}`
 return `<h2>Take one detail with you.</h2><p>Tomorrow, try this question before your first call.</p><blockquote>What small habit makes your mornings easier?</blockquote>
 <div class="box"><strong>Your goal</strong><br>${goals[picks[9]]||'Add one specific example'}.</div>
 <p>${[2,6,8].filter(i=>answers[i]?.done).length} of 3 speaking turns completed &nbsp;·&nbsp; ${Object.keys(submitted).length} of 2 listening tasks reviewed</p>
 <p class="sub">Next lesson &nbsp; / &nbsp; A booking that changed</p>${button('notes','Save practice notes')}`
}
function allowed(){
 if(speakSteps.includes(step))return answers[step]?.done&&(step!==1||picks[1]!=null)
 if(checks[step])return submitted[step]
 if([3,9].includes(step))return picks[step]!=null
 return true
}
function updateNext(){if($('#next'))$('#next').disabled=!allowed()||!!rec||requesting}
function render(){
 $('.progress i').style.width=100*step/11+'%'
 if(!step){
 page.innerHTML=`<section class="hero"><div class="copy"><div class="label">Lesson 01 &nbsp; / &nbsp; Speaking &amp; Listening</div><h1>Before the<br><em>First Call</em></h1>
 <p>Turn a short answer into a moment someone can picture. Listen for the detail, then try it in your own words.</p>
 ${button('start','Start lesson &nbsp; →')}</div>${scene(art('Tommy',1,true),calendar)}</section>
 <div class="foot"><span>Speaking Part 1 &nbsp; · &nbsp; 3 speaking turns &nbsp; · &nbsp; 2 listening tasks</span>${button('theme','▷ &nbsp; Preview theme','plain',!music)}</div>`
 musicState();return
 }
 const visual=portraits[step]?scene(portraits[step](),'',step===7):step===4?
  '<div class="listening-art" aria-hidden="true"><div class="clock"></div><div>Before the first call</div></div>':
  '<div class="listening-art" aria-hidden="true"><div class="annotation">Why?<br><em>When?</em></div></div>'
 const num=String(step).padStart(2,'0')
 page.innerHTML=`<section class="stage stage-${step}"><aside>${visual}<div class="talk"><div class="label" id="who"></div>
 <p id="caption" aria-live="polite"></p><div class="track"><i style="width:0"></i></div>${button('play','Play')}</div></aside>
 <article><div class="label">${num} &nbsp; / &nbsp; ${names[step]}</div><div class="stack" id="work">${content()}</div></article></section>
 <div class="foot">${button('prev','← &nbsp; Back','plain')}<b>${num} &nbsp; / &nbsp; 11</b>${button('next',step===11?'Start over':step===10?'Finish lesson &nbsp; →':'Continue &nbsp; →','primary',!allowed())}</div>`
 rest()
}
function revise(){
 $('#work').innerHTML=content()
 updateNext()
}
function rest(){
 if(!step)return
 const locked=checks[step]&&heard[step]&&!submitted[step]
 const first=lines[scripts[step][0]]
 page.querySelectorAll('.quiet').forEach(p=>p.classList.remove('quiet'))
 $('#who').textContent=checks[step]?'Listening practice':step===3?'Dan · Candidate':step===10?'Tommy · Coach':first[0]+' · '+roles[first[0]]
 $('#caption').textContent=locked?'Choose an answer to review the recording.':checks[step]?(submitted[step]?'Replay to check the evidence.':'Read the question before you press play.'):step===10?(picks[10]==null?'Select a question.':'Coaching tip'):step===3?'Listen to Dan’s two answers.':step===5?'A reason and an example.':step===9?'A personal example.':step===11?'One habit. One detail.':step===1?'Start with your name.':'Your turn to speak.'
 $('#play').disabled=!!locked||step===10&&picks[10]==null
 $('#play').textContent=locked?'Recording complete':heard[step]?'↻  Replay':'▷  Play'
}
function stop(){
 ++serial
 sound.pause()
 sound.onended=sound.onerror=sound.ontimeupdate=null
 active='';mode='';paused=false;queue=[];onFinish=null
 if($('.track i'))$('.track i').style.width='0'
 if($('#theme'))$('#theme').textContent='▷  Preview theme'
 document.querySelectorAll('[data-replay]').forEach(b=>b.textContent=b.closest('details')?'Play my recording':'Play back')
}
function audioFail(){
 stop()
 if($('#play')){rest();$('#caption').textContent='Playback stopped. Press play to try again.'}
}
function advanceAudio(){
 if(!queue.length){
   const finish=onFinish
   stop()
   finish?.()
   return
 }
 const token=serial
 const k=active=queue.shift()
 sound.src=mode==='personal'?answers[k].url:media[k]
 sound.volume=mode==='cue'?.53:1
 if(mode==='lesson'){
  const [name,,text]=lines[k]
  $('#who').textContent=name+' · '+roles[name]
  $('#caption').textContent=checks[step]?(k==='long'?'Dan’s morning':'Workshop planning'):(step===10?'Coaching tip':[2,6,8].includes(step)?'Listen to the question.':text)
  $('#play').textContent='Ⅱ  Pause'
  $('#play').disabled=false
  page.querySelectorAll('.portrait').forEach(p=>{
   p.classList.toggle('quiet',step===7&&p.dataset.name!==name)
   const index={welcome:0,hello:1,short:2,long:1,question:3,ryan:4,chris:3,agree:5,transfer:1,model:2,goal:4,close:5}[k]
   if(index!=null&&name===p.dataset.name)p.style.backgroundPositionX=index*20+'%'
  })
 }
 sound.onended=()=>{if(token===serial)advanceAudio()}
 sound.onerror=()=>{if(token===serial)audioFail()}
 sound.ontimeupdate=()=>{if($('.track i')&&mode!=='cue')$('.track i').style.width=(sound.currentTime/sound.duration||0)*100+'%'}
 sound.play().catch(()=>{if(token===serial)audioFail()})
}
function startAudio(kind,items,finish){
 stop();mode=kind;queue=[...items];onFinish=finish;advanceAudio()
}
function cue(k,end){if(music&&!rec&&!requesting)startAudio('cue',[k],end)}
function play(){
 if(mode==='lesson'){
   paused=!paused
   if(paused)sound.pause()
   else sound.play().catch(audioFail)
   $('#play').textContent=paused?'▷  Resume':'Ⅱ  Pause'
   return
 }
 if(checks[step]&&heard[step]&&!submitted[step])return
 const clips=step===10?['faq'+(picks[10]+1)]:scripts[step]
 startAudio('lesson',clips,()=>{
  const first=!heard[step]
  heard[step]=true
  rest()
  if((checks[step]||step===3)&&first)revise()
  if(step===11&&first)cue('done')
 })
}
function go(i){
 if(rec||requesting)return
 stop();step=i;render();window.scrollTo(0,0)
 if(!step||checks[step]||step===10)return
 if(step===1&&music&&!heard[1])cue('enter',play)
 else play()
}

function freeze(value){
 for(const b of document.querySelectorAll('button:not(#record),textarea')){
  if(value){b.dataset.wasDisabled=b.disabled?'1':'0';b.disabled=true}
  else if(b.dataset.wasDisabled!=null){b.disabled=b.dataset.wasDisabled==='1';delete b.dataset.wasDisabled}
 }
}
function finishRecord(){
 if(rec?.state==='recording'){
  clearInterval(elapsed)
  rec.stop()
  rec.stream.getTracks().forEach(t=>t.stop())
  $('#record').disabled=true
 }
}
async function record(){
 if(rec){finishRecord();return}
 if(requesting)return
 stop();rest();requesting=true;freeze(true)
 $('#record').disabled=true
 $('#status').textContent='Waiting for microphone access…'
 let stream
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true})
  const recorder=new MediaRecorder(stream)
  const chunks=[]
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  recorder.onstop=()=>{
   clearInterval(elapsed)
   stream.getTracks().forEach(t=>t.stop())
   rec=null;freeze(false)
   const a=answers[step]??={}
   if(chunks.length){
     if(a.url)URL.revokeObjectURL(a.url)
     a.url=URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType}))
     a.done=true
   }
   revise()
   if(!chunks.length)$('#status').textContent='No audio captured. Try again or use notes.'
  }
  recorder.start()
  rec=recorder;requesting=false
  $('#record').disabled=false;$('#record').textContent='Stop recording';$('#record').className='recording'
  const t=performance.now()
  $('#status').textContent='Recording · 0 / 30 seconds'
  elapsed=setInterval(()=>{
    const seconds=Math.floor((performance.now()-t)/1000)
    $('#status').textContent=`Recording · ${seconds} / 30 seconds`
    if(seconds>=30)finishRecord()
  },200)
 }catch{
   stream?.getTracks().forEach(t=>t.stop())
   requesting=false;rec=null;freeze(false);$('#record').disabled=false
   $('#status').textContent='Microphone unavailable. Allow access in your browser, practise aloud or write an answer.'
 }
}
function reset(){
 if(Object.keys(answers).length&&!confirm('Start again? This clears your recordings, notes and answers.'))return
 stop()
 for(const a of Object.values(answers))if(a.url)URL.revokeObjectURL(a.url)
 for(const map of [answers,heard,picks,submitted])for(const k of Object.keys(map))delete map[k]
 go(0)
}
function notes(){
 const text=['Lango IELTS · Life & Work','01 · Before the First Call','',
 ...[2,6,8].map(i=>[names[i],words(scripts[i][0]),answers[i]?.note||(answers[i]?.done?'Practised orally':'Not attempted'),''].join('\n')),
 ...[4,7].filter(i=>submitted[i]).map(i=>[checks[i].question,'Your choice — '+checks[i].options[picks[i]],checks[i].evidence,''].join('\n')),
 'Practice goal — '+(goals[picks[9]]||'Add one specific example'),
 'Tomorrow — What small habit makes your mornings easier?'].join('\n')
 const link=document.createElement('a')
 link.download='Life-and-Work-01.txt';link.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
page.oninput=e=>{
 if(e.target.tagName!=='TEXTAREA')return
 const a=answers[step]??={}
 a.note=e.target.value
 $('#saveNote').disabled=!a.note.trim()
 a.done=!!(a.note.trim()||a.url||a.spoken)
 updateNext()
 $('#status').textContent=a.done?'Your notes are on this page. Use Save answer to review them.':'Type an answer or practise aloud.'
}
page.onclick=e=>{
 const b=e.target.closest('button')
 if(!b||b.disabled)return
 if(b.hasAttribute('data-choice')){
  picks[step]=Number(b.dataset.choice)
  if(step===10){stop();revise();play()}
  else if(step===1){
    page.querySelectorAll('[data-choice]').forEach(x=>x.setAttribute('aria-pressed',x===b))
    updateNext()
  }else revise()
  return
 }
 if(b.hasAttribute('data-replay')){
   const key=b.dataset.replay
   if(mode==='personal'&&active===key){stop();rest();return}
   rest()
   startAudio('personal',[key],rest);b.textContent='Stop playback'
   return
 }
 switch(b.id){
 case 'start':go(1);break
 case 'prev':go(step-1);break
 case 'next':if(step===11)reset();else go(step+1);break
 case 'theme':
   if(mode==='cue')stop()
   else{cue('theme');b.textContent='Stop theme'}
   break
 case 'play':play();break
 case 'record':record();break
 case 'saveNote':stop();rest();revise();$('textarea').closest('details').open=false;break
 case 'aloud':
   stop();rest()
   Object.assign(answers[step]??={},{spoken:true,done:true});revise();break
 case 'submit':
   submitted[step]=true;rest();revise();cue('reveal');break
 case 'notes':notes();break
 }
}
function musicState(){
 $('#music').textContent=music?'Music on':'Music off'
 $('#music').setAttribute('aria-pressed',music)
 if($('#theme'))$('#theme').disabled=!music
}
$('#music').onclick=()=>{
 music=!music
 if(!music&&mode==='cue'){
   const intro=active==='enter'
   stop();if(intro)play()
 }
 musicState()
}
$('#outline').onclick=()=>{
 $('nav').innerHTML=names.map((n,i)=>`<button data-step="${i}" ${i===step?'aria-current="step"':''}><span class="letter">${String(i).padStart(2,'0')}</span>${n}</button>`).join('')
 menu.showModal()
}
$('#dismiss').onclick=()=>menu.close()
$('nav').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 menu.close()
 const i=Number(b.dataset.step)
 if(i!==step)go(i)
}
window.addEventListener('pagehide',()=>{finishRecord();stop()})
render()
musicState()

