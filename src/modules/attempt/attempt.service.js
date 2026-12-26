import { runTests } from '../../runner/run.js'
import { hintResult, reactReview, reviewResult } from '../../schemas/ai.js'
import { buildReviewPrompt, HINT_SYSTEM, REVIEW_SYSTEM } from './attempt.prompts.js'
import { nextSkill, normalizeOutput } from './attempt.rules.js'
const FALLBACK={review:"AI izohi olinmadi. Natija testlar bo'yicha.",question:"Nega aynan shu yechimni tanladingiz?"}
const httpError=(status,message)=>Object.assign(new Error(message),{status})
export const createAttemptService=({prisma,ai})=>{
 const askReview=(schema,input)=>ai.askJson({purpose:'REVIEW',schema,system:REVIEW_SYSTEM,prompt:buildReviewPrompt(input)})
 const testResults=async(task,answer)=>{
  if(task.type==='OUTPUT')return [{name:'Kutilgan console.log chiqishi',passed:normalizeOutput(answer)===normalizeOutput(task.solution),hidden:false}]
  const results=await runTests({code:answer,functionName:task.functionName,testCases:task.testCases})
  return results.map(({name,passed,hidden})=>({name,passed,hidden}))
 }
 const grade=async(input)=>{
  const {task,answer}=input
  if(task.type==='REACT'){
   try {
    const {data}=await askReview(reactReview,input)
    const results=task.rubric.map((name,i)=>({name,passed:data.items[i]?.passed===true,hidden:false}))
    return {results,review:data.review,question:data.question}
   } catch(error) {
    console.error('REACT rubrikasi baholanmadi:',error.message)
    return {results:task.rubric.map((name)=>({name,passed:false,hidden:false})),...FALLBACK}
   }
  }
  const results=await testResults(task,answer)
  try{const {data}=await askReview(reviewResult,{...input,results});return {results,...data}}
  catch(error){console.error('AI izohi olinmadi:',error.message);return {results,...FALLBACK}}
 }
 return {
  async hint(id,answer=''){
   const assignment=await prisma.assignment.findUnique({where:{id},include:{task:true}})
   if(!assignment)throw httpError(404,'Topshiriq topilmadi')
   if(assignment.status==='DONE')throw httpError(409,'Topshiriq allaqachon yakunlangan.')
   if(!assignment.sessionStartedAt)throw httpError(409,'Avval topshiriqni boshlang.')
   const {data}=await ai.askJson({purpose:'REVIEW',schema:hintResult,system:HINT_SYSTEM,prompt:`Topshiriq: ${assignment.task.title}\nTalab: ${assignment.task.description}\nBoshlang'ich kod: ${assignment.task.starter}\nO'quvchi kodi:\n${answer||'(hali kod yozilmagan)'}\nOldin berilgan ishoralar: ${JSON.stringify(assignment.sessionHints??[])}\nYangi bitta ishora ber.`})
   const hints=[...(assignment.sessionHints??[]),{hint:data.hint,focus:data.focus,createdAt:new Date().toISOString()}]
   await prisma.assignment.update({where:{id},data:{sessionHints:hints}})
   return {hint:data.hint,focus:data.focus,count:hints.length}
  },
  async submit(id,{answer,leaves=0,pastes=0},now=new Date()){
   const assignment=await prisma.assignment.findUnique({where:{id},include:{task:{include:{testCases:true}}}})
   if(!assignment)throw httpError(404,'Topshiriq topilmadi')
   if(!assignment.startedAt)throw httpError(409,'Avval topshiriqni boshlang')
   if(assignment.status==='DONE')throw httpError(409,'Topshiriq muvaffaqiyatli yakunlangan.')
   const activeNow=assignment.sessionStartedAt?Math.max(0,Math.floor((now-assignment.sessionStartedAt)/1000)):0
   const seconds=assignment.activeSeconds+activeNow
   const {task}=assignment
   const graded=await grade({task,answer,seconds,leaves,pastes,hints:assignment.sessionHints??[]})
   const passed=graded.results.length>0&&graded.results.every((r)=>r.passed)
   const skill=await prisma.skill.findUnique({where:{type:task.type}})
   const next=nextSkill(task.type,skill,{passed,seconds,minutes:task.minutes})
   await prisma.$transaction([
    prisma.attempt.create({data:{assignmentId:id,answer,seconds,leaves,pastes,passed,testResults:graded.results,review:graded.review,question:graded.question,hints:assignment.sessionHints??[]}}),
    prisma.assignment.update({where:{id},data:{status:passed?'DONE':'TODO',activeSeconds:0,sessionStartedAt:null,startedAt:null,sessionHints:[]}}),
    ...(passed && !assignment.isTest ? [prisma.skill.upsert({where:{type:task.type},create:{type:task.type,...next},update:next})] : []),
   ])
  },
  async explain(id,explanation,attemptId){
   if(!attemptId)throw httpError(400,'Urinish identifikatori yuborilmadi')
   const {count}=await prisma.attempt.updateMany({where:{id:attemptId,assignmentId:id,explanation:null},data:{explanation}})
   if(count===0)throw httpError(409,'Izoh allaqachon yozilgan yoki urinish topilmadi')
  },
 }
}
