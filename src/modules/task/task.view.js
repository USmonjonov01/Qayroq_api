import { lessonFor } from '../../curriculum/index.js'
export const levelLabel=(type,level)=>type==='ALGORITHM'?`${level} kyu`:`${level}-daraja`
export const statusOf=(assignment,today)=>assignment.status==='DONE'?'done':assignment.date<today?'missed':'todo'
// OUTPUT javobining o'zini ko'rsatib bo'lmaydi, shuning uchun yozish shakli boshqa kodda ko'rsatiladi.
const OUTPUT_FORMAT=`Har bir console.log natijasini alohida qatorga, konsolda chiqish tartibida yozing.
Masalan, console.log(1 + 1); console.log('a') uchun javob:
2
a`
export const toTaskView=(assignment,today)=>{
 const {task}=assignment,latest=assignment.attempts?.[0]??assignment.attempt??null,isOutput=task.type==='OUTPUT'
 const examples=(task.testCases??[]).filter((test)=>!test.hidden).slice(0,3).map((test)=>({input:test.input,expected:test.expected,name:test.name}))
 return {id:assignment.id,type:task.type.toLowerCase(),level:levelLabel(task.type,task.level),title:task.title,minutes:task.minutes,status:statusOf(assignment,today),
  spent:latest?assignment.attempts.reduce((sum,a)=>sum+a.seconds,0):assignment.activeSeconds??null,description:isOutput?`${task.description}\n\n${task.starter}`:task.description,starter:isOutput?'':task.starter,
  examples:isOutput?[]:examples,format:isOutput?OUTPUT_FORMAT:null,
  // Brauzerda ishga tushirish uchun. code: terminal shu kodni bajarmasligi kerak.
  functionName:task.functionName??null,code:isOutput?task.starter:null,
  lastAnswer:latest?.answer??null,hints:assignment.sessionHints??[],
  lesson:lessonFor(task),
  focus:task.focus??null,
  attemptsCount:assignment._count?.attempts??(latest?1:0),canRetry:assignment.status!=='DONE'}
}
