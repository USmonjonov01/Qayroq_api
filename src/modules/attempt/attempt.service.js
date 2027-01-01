import { runTests } from '../../runner/run.js'
import { explanationResult, hintResult, reactReview, reviewResult } from '../../schemas/ai.js'
import { revealsCode } from '../../schemas/teaching.js'
import { sessionSeconds } from '../task/task.timer.js'
import { buildExplainPrompt, buildHintPrompt, buildReviewPrompt, EXPLAIN_SYSTEM, HINT_SYSTEM, REVIEW_SYSTEM } from './attempt.prompts.js'
import { nextSkill, normalizeOutput } from './attempt.rules.js'
import { describeCodeState } from './hint.context.js'
import { createHintQuota } from './hint.quota.js'
const httpError=(status,message)=>Object.assign(new Error(message),{status})
export const createAttemptService=({prisma,ai,timeZone})=>{
 const quota=createHintQuota({prisma,timeZone})
 const askReview=(schema,input)=>ai.askJson({purpose:'REVIEW',schema,system:REVIEW_SYSTEM,prompt:buildReviewPrompt(input)})
 const testResults=async(task,answer)=>{
  if(task.type==='OUTPUT')return [{name:'Kutilgan console.log chiqishi',passed:normalizeOutput(answer)===normalizeOutput(task.solution),hidden:false}]
  const results=await runTests({code:answer,functionName:task.functionName,testCases:task.testCases})
  return results.map(({name,passed,hidden})=>({name,passed,hidden}))
 }
 const grade=async(input)=>{
  const {task,answer}=input
  // REACT kodi ishga tushirilmaydi: AI javob bermasa urinish saqlanmaydi, yolg'on "yiqildi" yozilmaydi.
  if(task.type==='REACT'){
   const {data}=await askReview(reactReview,input)
   const results=task.rubric.map((name,i)=>({name,passed:data.items[i]?.passed===true,hidden:false}))
   const safe=(value,fallback)=>revealsCode(value)?fallback:value
   return {results,review:safe(data.review,"Mezonlardan qaysilari o'tmaganini ko'ring."),question:safe(data.question,'Nega aynan shu yechimni tanladingiz?'),weakness:safe(data.weakness,'')}
  }
  // Kodni tayyor testlar tekshiradi: AI chaqirilmaydi, javob darhol qaytadi.
  return {results:await testResults(task,answer)}
 }
 return {
  async hint(id,answer=''){
   const assignment=await prisma.assignment.findUnique({where:{id},include:{task:{include:{testCases:true}}}})
   if(!assignment)throw httpError(404,'Topshiriq topilmadi')
   if(assignment.status==='DONE')throw httpError(409,'Topshiriq allaqachon yakunlangan.')
   if(!assignment.sessionStartedAt)throw httpError(409,'Avval topshiriqni boshlang.')
   const taken=await quota.take()
   if(!taken)throw httpError(429,'Bugungi 3 ta ishora tugadi. Ertaga yangilanadi.')
   try{
    const {task}=assignment
    const state=await describeCodeState(task,answer)
    const {data}=await ai.askJson({purpose:'REVIEW',schema:hintResult,system:HINT_SYSTEM,
     prompt:buildHintPrompt({task,answer,state,hints:assignment.sessionHints??[]})})
    const hints=[...(assignment.sessionHints??[]),{hint:data.hint,focus:data.focus,createdAt:new Date().toISOString()}]
    await prisma.assignment.update({where:{id},data:{sessionHints:hints}})
    return {hint:data.hint,focus:data.focus,count:hints.length,left:await quota.left()}
   }catch(error){
    await quota.giveBack(taken)
    throw error
   }
  },
  async submit(id,{answer,leaves=0,pastes=0},now=new Date()){
   const assignment=await prisma.assignment.findUnique({where:{id},include:{task:{include:{testCases:true}},attempts:{select:{seconds:true}}}})
   if(!assignment)throw httpError(404,'Topshiriq topilmadi')
   if(!assignment.startedAt)throw httpError(409,'Avval topshiriqni boshlang')
   if(assignment.status==='DONE')throw httpError(409,'Topshiriq muvaffaqiyatli yakunlangan.')
   const activeNow=sessionSeconds(assignment,now)
   const seconds=assignment.activeSeconds+activeNow
   const {task}=assignment
   const graded=await grade({task,answer,seconds,leaves,pastes,hints:assignment.sessionHints??[]})
   const passed=graded.results.length>0&&graded.results.every((r)=>r.passed)
   const skill=await prisma.skill.findUnique({where:{type:task.type}})
   // Tez topshirib, qayta urinish "vaqtida ulgurdi" bo'lib qolmasin.
   const total=seconds+(assignment.attempts??[]).reduce((sum,a)=>sum+a.seconds,0)
   const next=nextSkill(task.type,skill,{passed,seconds:total,minutes:task.minutes})
   await prisma.$transaction([
    prisma.attempt.create({data:{assignmentId:id,answer,seconds,leaves,pastes,passed,testResults:graded.results,review:graded.review??null,question:graded.question??null,weakness:graded.weakness||null,hints:assignment.sessionHints??[]}}),
    prisma.assignment.update({where:{id},data:{status:passed?'DONE':'TODO',activeSeconds:0,sessionStartedAt:null,startedAt:null,sessionHints:[]}}),
    ...(passed && !assignment.isTest ? [prisma.skill.upsert({where:{type:task.type},create:{type:task.type,...next},update:next})] : []),
   ])
  },
  // Faqat so'ralganda ishlaydigan AI tahlili. Bir urinish uchun bir marta.
  async analyze(id,attemptId){
   const attempt=await prisma.attempt.findUnique({where:{id:attemptId},include:{assignment:{include:{task:true}}}})
   if(!attempt||attempt.assignmentId!==id)throw httpError(404,'Urinish topilmadi')
   if(attempt.review)return
   const {task}=attempt.assignment
   const {data}=await askReview(reviewResult,{task,answer:attempt.answer,seconds:attempt.seconds,leaves:attempt.leaves,pastes:attempt.pastes,hints:attempt.hints??[],results:attempt.testResults})
   await prisma.attempt.update({where:{id:attemptId},data:{review:data.review,question:data.question,weakness:data.weakness||null}})
  },
  // Izoh avval saqlanadi: AI javob bermasa ham yo'qolmaydi va qayta yuborsa bo'ladi.
  async explain(id,explanation,attemptId){
   if(!attemptId)throw httpError(400,'Urinish identifikatori yuborilmadi')
   const {count}=await prisma.attempt.updateMany({where:{id:attemptId,assignmentId:id,feedback:null},data:{explanation}})
   if(count===0)throw httpError(409,'Izohga javob berilgan yoki urinish topilmadi')
   const attempt=await prisma.attempt.findUnique({where:{id:attemptId},include:{assignment:{include:{task:true}}}})
   const {data}=await ai.askJson({purpose:'REVIEW',schema:explanationResult,system:EXPLAIN_SYSTEM,
    prompt:buildExplainPrompt({task:attempt.assignment.task,answer:attempt.answer,question:attempt.question,explanation})})
   await prisma.attempt.update({where:{id:attemptId},data})
   return data
  },
 }
}
