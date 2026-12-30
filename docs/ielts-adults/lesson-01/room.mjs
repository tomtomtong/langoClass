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
const open=(q,ask,reveal)=>({kind:'ask',q,ask,reveal,seconds:40,open:true})
// With an `answer` the AI marks each phone against it, so the learner gets a comment on their own words.
const marked=(q,ask,answer,reveal)=>({kind:'ask',q,ask,answer,reveal,seconds:45})
const quiz=(q,options,correct,reveal,wrong,extra)=>({kind:'quiz',q,options,correct,line:options[correct],reveal,timeLimit:25,
 ask:q+' '+options.map((s,i)=>'ABC'[i]+'. '+s.replace(/[.?]$/,'')+'.').join(' '),
 wrongLines:Object.fromEntries(Object.entries(wrong).map(([i,l])=>[options[i],[l]])),...extra})
const build=(title,say,pairs,extra)=>({kind:'teach',layout:'build',title:[title],say,tommy:'side',pairs:pairs.map((p,i)=>({emoji:'0'+(i+1),...p})),...extra})
// A sentence everyone reads aloud on their phone; the phone shows how clear each word was.
const aloud=(sentence,ask,again,extra)=>({kind:'speak',language:'en',sentence,emoji:'🎙️',seconds:20,tommy:'side',ask:ask+' '+sentence,again:again+' '+sentence,...extra})
// The cast act this one out. `say` is Tommy's version of the page, kept for a player that cannot show the dialogue.
const story=(scene,hook,hookSay,turns,say,why,whySay,card)=>({kind:'fact',art:{scene},hook,hookSay,bubble:hook,say,why,whySay,card,detectives:false,
 dialogue:turns.map(([speaker,text])=>({speaker,text}))})
// Read out after the quizzes and after the marked answers, so nothing here speaks of options or of listening.
const analysis={
 leadIn:['Let’s see how you did.','Here are the class results.','Let’s look at your answers.'],
 allRight:['Everyone got there. That was careful work.','All of you got it. Well done.','A full set of good answers.'],
 mostRight:['Most of you got it. Let’s check why it works.','Most answers are right. Good work.','That was clear to most of you.'],
 mixed:['The class is divided, so this one is worth a closer look.','We have a split. Let’s compare.','About half of you got it. Let’s go through it.'],
 mostWrong:['Many of you were close. Let’s see what was missing.','This one is easy to miss. We’ll go through it together.','A few of you got it. Let’s see how.'],
 noneRight:['Nearly there. Let’s see what was missing.','That was a hard one. We’ll go through it together.','Not yet, and that’s fine. This is why we practise.'],
 noAnswers:['No answers came in. Try the next one on your phone.','I didn’t receive an answer. Let’s look at it together.','Nothing came through that time. Join in on the next one.'],
 singleRight:['That’s right. Well done.','Yes. You got it.','Good. That is exactly it.'],
 singleWrong:['Close. Let’s see what was missing.','Not quite. Here is the difference.','Nearly. Let’s check it again.'],
 someSilent:['Some answers didn’t arrive. Try the next one, even when you aren’t sure.','A few phones were quiet. In the test, always give an answer.','Not everyone answered in time. Join in on the next one.']
}
const speakAnalysis={
 leadIn:['Let’s hear how that sounded.','Here is how clearly each word came through.','Let’s look at your speaking.'],
 allRight:['Every phone understood you clearly. Well done.','Clear speaking from everyone.','That came through clearly across the class.'],
 mostRight:['Most of you came through clearly.','Clear speaking from most of the class.','Good. Most sentences were easy to follow.'],
 mixed:['Some sentences were clearer than others. Slow down on the key words.','A mixed result. Give the last sound of each word a little more time.','Some of you were easy to follow. Let’s keep practising.'],
 mostWrong:['That sentence was difficult to catch. Try it again at a slower pace.','Many words ran together. Pause before the reason.','Let’s take that one more slowly next time.'],
 noneRight:['The phones found that hard to hear. Move closer and speak a little slower.','That one didn’t come through well. We can practise it again.','Not clear yet. Try short groups of words.'],
 noAnswers:['I didn’t receive any recordings. Press the button before you speak.','No recordings came in that time.','It was quiet that time. You can practise it after class.'],
 singleRight:['That was clear and easy to follow.','Well said. I heard each part.','Clear speaking. Well done.'],
 singleWrong:['Some words were hard to catch. Slow down a little.','Nearly. Give the key words more time.','Try it once more in two short parts.'],
 someSilent:['Some recordings didn’t arrive. Check the button next time.','A few phones were quiet. Join in on the next one.','We didn’t hear from everyone. You can practise this later.']
}
const lesson={
 version:1,id:'ielts-adults-01',title:'Before the First Call',theme:'mist',visualStyle:'editorial-news',pace:{point:.5},
 eyebrow:'Lango IELTS · Life & Work · Lesson 01',voice,cast,analysis,speakAnalysis,
 tutor:{enabled:true,language:'en',sttLanguage:'en',audience:'Adults practising IELTS speaking and listening. Use English throughout. Give specific suggestions without estimating bands.',
 leadIns:['Let’s take that question.','Here is a question about the lesson.','Let’s consider this one.'],
 leadOuts:['Let’s return to the interview.','Back to our example.','Let’s continue.']},
 audio:{bgm:{lobby:{src:src('theme'),trim:.55}},sfx:Object.fromEntries(music.slice(1).map(k=>[k,{src:src(k),volume:.5}])),
 credit:music.map(k=>({file:file(k),source:'Original opening theme and excerpts generated with OpenAI Sound for Life & Work',creator:'Lango · Sound',license:'Local pilot. Confirm distribution terms before publication.',downloaded:'2026-12-28'}))},
 intro:{title:['Before the','First Call'],sub:'Speaking Part 1 and listening for detail',say:[line('welcome')]},
 // The plan: a goal, a first try, watch it done badly then well, the pattern, language for it, words for it, a marked second try, then the same skill in listening and on a new question.
 scenes:[
 {kind:'ask',q:'Where does your day begin?',ask:line('hello'),reveal:'Thank you. Keep that routine in mind. You’ll use it today.',seconds:30,warmup:true,tommy:'side'},
 build('Today’s goal','By the end of this lesson, you’ll turn a short answer into a full one. Here is what you are preparing for.',[
 {home:'Speaking Part 1',sentence:'Four to five minutes of questions about your life.',chip:'TEST',say:'In Speaking Part 1, the examiner asks about familiar things. Your work, your studies, your home. It lasts four to five minutes.'},
 {home:'What they listen for',sentence:'What do you say? Can you keep going? Is it clear and correct?',chip:'MARKS',say:'What you say matters. Answer the question and add real details. The examiner also listens to how easily you keep going, your vocabulary, your grammar, and your pronunciation.'},
 {home:'Your goal today',sentence:'Answer, reason, example. In two or three sentences.',chip:'GOAL',say:'So today you need one pattern. Answer, then a reason, then an example. First, let’s hear how you answer now.'}],{bgm:'lobby'}),
 open(line('question'),'This is your first try. Answer the way you normally would. '+line('question'),'Good. Remember what you said. You’ll answer it again later and compare.'),
 story('wp-short-answer','Watch: too short','Now watch Dan try the same question with Jessica. Listen to how much he gives her.',[
 ['Jessica',line('question')],['Dan',line('short')],['Jessica','I see. And why is that?'],['Dan','Um. It’s quiet.']],
 'Dan says one short sentence, so Jessica has to ask him why.','She had to ask twice.','Dan’s English is correct. But Jessica had to ask again to get more. In the test, you want to give her that yourself.','Don’t wait for “why?”'),
 story('wp-build-answer','Watch: Dan builds it','Dan’s answer was correct, but it stopped too soon. Chris helps him build it.',[
 ['Chris','You’ve answered the question. That’s step one. Now tell me why.'],
 ['Dan','I usually get to the office early because it’s quiet.'],
 ['Chris','Better. Now give me one real morning.'],
 ['Dan','Yesterday I finished a report before the first call.'],
 ['Chris','There it is. An answer, a reason, and an example. That’s a full answer.']],
 'Chris helps Dan add a reason, and then one real morning.','Same idea, three steps.','Dan kept his first sentence. He only added a reason and one real morning. That took him ten seconds.','Answer + reason + example'),
 build('Answer, Reason, Example','Let’s write down what Dan did. Three short steps, always in this order.',[
 {home:'Answer',sentence:'I usually get to the office early.',chip:'1',say:'Step one. Answer the question straight away. Use the words of the question to help you start.'},
 {home:'Reason',sentence:'because it’s quiet.',chip:'2',say:'Step two. Add because, and give one reason. The examiner doesn’t need to ask you why.'},
 {home:'Example',sentence:'Yesterday I finished a report before the first call.',chip:'3',say:'Step three. Give one real moment. Yesterday, last week, this morning. Then stop. You’ve said enough.'}]),
 quiz('Which part of Dan’s answer is the example?',['It’s quiet in the office','He finished a report yesterday','He gets to the office early'],1,
 'He finished a report yesterday. It happened once, on a real morning, so it’s his example.',
 {0:'It’s quiet is his reason. It tells us why he goes early.',2:'He gets there early is his direct answer. It comes first.'},
 {clip:mix('interview',['question','short','question','long']),intro:'Here are both of Dan’s answers. Listen for the answer, the reason, and the example.'}),
 // Three sentences to take away. Each one is read aloud on the phones and checked.
 aloud('I usually walk to work because it wakes me up.','Here are three sentences you can use in the test. Read each one aloud on your phone. The first gives your answer and your reason.',
 'Keep the pattern. I usually, then because. Change the rest to fit your own life.'),
 aloud('For example, yesterday I planned my whole day on the way.','The second one starts your example.',
 'Keep the start. For example, yesterday. Then say what you did.'),
 aloud('Sorry, could you repeat that?','The third is for when you didn’t hear the question. You can ask the examiner to repeat it. That’s fine in Part 1.',
 'It’s polite, and it gives you a moment to think.',{tommy:'bust'}),
 build('Two tenses, two jobs','Look at the verbs. The examiner will notice when you change tense correctly.',[
 {home:'Every day',sentence:'I usually check my messages first.',chip:'NOW',say:'For a habit, use the present. I usually check my messages first. Not I am usually check.'},
 {home:'One day',sentence:'Yesterday I checked my calendar first.',chip:'PAST',say:'For your example, use the past. Yesterday I checked my calendar first. Listen for the end of checked.'}],{tommy:'bust'}),
 quiz('Which sentence is correct?',['Yesterday I finish my report early.','Yesterday I finished my report early.','I am usually finish my report early.'],1,
 'Yesterday tells us it is over, so we need the past. Yesterday I finished my report early.',
 {0:'Yesterday needs the past. Finish becomes finished.',2:'Usually goes with the simple present. I usually finish. We don’t need am.'},{tommy:'side'}),
 // The words the matching Lango app lesson practises, so the learner meets them here first. "Concentrate on" comes with the new question.
 build('Words for your routine','Here are four useful phrases for talking about your day. You’ll practise them again in the Lango app.',[
 {home:'get a head start',sentence:'I leave early to get a head start.',chip:'1',say:'Get a head start means you begin before other people do. I leave early to get a head start.',repeat:'Say it with me. Get a head start.'},
 {home:'commute',sentence:'My commute takes half an hour.',chip:'2',say:'Your commute is your usual journey to work or study. My commute takes half an hour.',repeat:'Say it with me. Commute.'},
 {home:'settle in',sentence:'I make some tea while I settle in.',chip:'3',say:'Settle in means you get comfortable before you begin. I make some tea while I settle in.',repeat:'Say it with me. Settle in.'},
 {home:'run through',sentence:'I run through my notes before a call.',chip:'4',say:'Run through means you check something quickly, from start to end. I run through my notes before a call.',repeat:'Say it with me. Run through.'}]),
 quiz('Jessica checks her notes quickly before a call. What does she do?',['She settles in','She runs through her notes','She gets a head start'],1,
 'She runs through her notes. Run through means a quick check, from start to end.',
 {0:'Settle in is about getting comfortable. She is checking something.',2:'Get a head start is about beginning early. She is checking something.'}),
 {kind:'speak',language:'en',sentence:'I usually arrive early because the office is quiet.',emoji:'🎙️',seconds:25,tommy:'side',
 ask:'Now for clear speaking. Take a small pause before because. I usually arrive early because the office is quiet.',
 again:'Listen to the two parts. I usually arrive early. Because the office is quiet.'},
 marked(line('question'),'Now answer your first question again. This time use all three steps. Try one of the new phrases too. '+line('question'),
 'A direct answer, a reason with because, and one real example from a particular day. It needs all three.',
 'Look at your phone. It shows what was clear, and what to work on next. Now compare it with your first try. Did you add a reason and one real moment?'),
 quiz('What will they do first on Saturday?',['Check the microphones','Meet the technician','Put out the name cards'],2,
 'They will put out the name cards. The first idea changed, so the first thing you hear isn’t always the answer.',
 {0:'That was Ryan’s first idea. Then Chris changed the plan.',1:'The technician comes at eight thirty. They start before that.'},
 {clip:mix('handover',['ryan','chris','agree']),intro:'The Listening test uses everyday talk too. Ryan and Chris are planning a workshop. Listen for the plan they agree on.'}),
 story('wp-change-of-plan','Watch: the plan changes','Let’s watch that conversation again, and see where the plan changes.',[
 ['Ryan','Shall we test the microphones first?'],['Chris','The technician won’t arrive until eight thirty. Can we put out the name cards first?'],['Ryan','That works. Name cards first, then the microphones.']],
 'Ryan wants to test the microphones. Chris suggests the name cards first, and Ryan agrees.','The first idea was crossed out.','You heard microphones first, but they agreed on the name cards. In the Listening test, wait until both people agree.','Wait until they agree'),
 build('Hear the change','Speakers often change their minds in the Listening test. These phrases warn you.',[
 {home:'Can we … first?',sentence:'Can we put out the name cards first?',chip:'WAIT',say:'This one means a new idea is coming. Keep your pencil up and don’t write yet.',repeat:'Say it with me. Can we put out the name cards first?'},
 {home:'That works.',sentence:'That works. Name cards first.',chip:'WRITE',say:'This one means they agree. Now write your answer.',repeat:'Say it with me. That works. Name cards first.'}]),
 marked(line('transfer'),'Here is a new question, with the same three steps. '+line('transfer'),
 'A time or place, a reason with because, and one real example from a particular day. It needs all three.',
 'Read the comment on your phone. You used the same pattern on a new question. That’s exactly what you’ll do in the test.'),
 build('One full answer','Here is one way to answer it. Listen for the three steps.',[
 {home:'Answer and reason',sentence:'I concentrate best on the train because nobody needs me there.',chip:'1 + 2',say:'I concentrate best on the train because nobody needs me there. That is the answer and the reason.'},
 {home:'Example',sentence:'Yesterday I read a whole chapter before my stop.',chip:'3',say:'Yesterday I read a whole chapter before my stop. One real day, in the past tense.'},
 {home:'concentrate on',sentence:'I can concentrate on my book there.',chip:'SAY',say:'One more useful phrase. Concentrate on means you give something all your attention. I can concentrate on my book there.',repeat:'Say it with me. Concentrate on.'}],{bgm:'lobby'}),
 {kind:'qa',title:'Ask Tommy',say:'What would you like to ask about building an answer?',close:'Thank you. Let’s finish with what to remember.',seconds:90,tommy:'bust'}
 ].map(s=>({tommy:'off',bgm:'silent',...s})),
 outro:{rows:[['1','Answer','the question','first'],['2','Add','because and','one reason'],['3','Give','one real','example']],
 say:'Three things to keep. Answer first. Add because and one reason. Then give one real example, in the past tense.',bye:'Before your next call, try it once out loud.'},
 // The same lesson in Lango 3.0's IELTS course. It opens on the course list, so the steps say where to go.
 practice:{url:'https://lango-ielts-demo.langolearningapp.workers.dev/',title:'Lesson 1: Before the First Call',note:'16 short activities. No sign-in needed.',
 steps:['Scan, or tap the button on your phone','Under Speaking, choose Lesson 1','Finish with Jessica’s interview'],
 say:'Your practice is ready in the Lango app. Scan the code, or tap the button on your phone. Under Speaking, choose Lesson 1, Before the First Call. You’ll use today’s phrases again. Then Jessica will interview you, one to one.'}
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
