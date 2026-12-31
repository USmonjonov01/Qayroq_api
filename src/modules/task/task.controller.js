import { dateLabel } from '../stats/stats.service.js'
import { courseView, loadDone } from '../../curriculum/index.js'
import { createHintQuota } from '../attempt/hint.quota.js'
import { DAILY_PLAN, todayIn } from './task.service.js'
import { toTaskView } from './task.view.js'
import { isStale, sessionSeconds } from './task.timer.js'
const verdictView=(verdict,today,tasks)=>({
 // Hammasi bajarilgan, xulosa hali yozilmagan: sahifa kutib turadi.
 pending:tasks.length===DAILY_PLAN.length&&tasks.every((a)=>a.status==='DONE')&&verdict?.date.getTime()!==today.getTime(),
 text:verdict?.text??"Xulosa bugungi topshiriqlar bajarilganda yoki kun oxirida chiqadi.",
 label:!verdict||verdict.date.getTime()===today.getTime()?'Bugungi AI xulosasi':`${dateLabel(verdict.date)} kungi AI xulosasi`,
})
const include={task:{include:{testCases:{where:{hidden:false},take:3}}},attempts:{orderBy:{submittedAt:'desc'},take:1},_count:{select:{attempts:true}}}
export const createTaskController=({prisma,timeZone,daily=null,verdictJob=null})=>{
 const quota=createHintQuota({prisma,timeZone})
 return {
  async today(_req,res){
   const today=todayIn(timeZone)
   verdictJob?.ensure()
   const [tasks,unfinished,verdict,done]=await Promise.all([
    prisma.assignment.findMany({where:{date:today,isTest:false},include,orderBy:{position:'asc'}}),
    prisma.assignment.findMany({where:{date:{lt:today},isTest:false,status:{not:'DONE'}},include,orderBy:[{date:'desc'},{position:'asc'}],take:50}),
    prisma.verdict.findFirst({orderBy:{date:'desc'}}),
    loadDone(prisma),
   ])
   // To'plam to'liq bo'lmasa, sahifa ochilishi ham yaratishni boshlaydi.
   if(tasks.length<DAILY_PLAN.length)daily?.ensure()
   const generation=tasks.length<DAILY_PLAN.length?daily?.status():null
   res.json({course:courseView(done),generating:generation?.generating??false,generationError:generation?.error??null,tasks:tasks.map((a)=>toTaskView(a,today)),unfinished:unfinished.map((a)=>toTaskView(a,today)),verdict:verdictView(verdict,today,tasks)})
  },
  // Javob kutilmaydi: yaratish bir necha daqiqa olishi mumkin.
  async generateToday(_req,res){
   daily?.ensure({force:true})
   res.status(202).json(daily?.status()??{generating:false,error:null})
  },
  async getOne(req,res){
   const assignment=await prisma.assignment.findUnique({where:{id:req.valid.params.id},include:{...include,task:{include:{testCases:{where:{hidden:false},take:3}}}}})
   if(!assignment)return res.status(404).json({error:'Topshiriq topilmadi'})
   res.json(toTaskView(assignment,todayIn(timeZone)))
  },
  async start(req,res){
   const {id}=req.valid.params,now=new Date()
   const current=await prisma.assignment.findUnique({where:{id}})
   // Uzilib qolgan eski seans yopiladi: faqat signal kelib turgan qismi qo'shiladi.
   if(current&&isStale(current,now))await prisma.assignment.updateMany({where:{id,sessionStartedAt:current.sessionStartedAt},data:{activeSeconds:{increment:sessionSeconds(current,now)},sessionStartedAt:null}})
   await prisma.assignment.updateMany({where:{id,sessionStartedAt:null,status:{not:'DONE'}},data:{startedAt:now,sessionStartedAt:now,sessionSeenAt:now}})
   await prisma.assignment.updateMany({where:{id,sessionStartedAt:{not:null}},data:{sessionSeenAt:now}})
   const assignment=await prisma.assignment.findUnique({where:{id}})
   if(!assignment)return res.status(404).json({error:'Topshiriq topilmadi'})
   if(assignment.status==='DONE')return res.status(409).json({error:'Topshiriq muvaffaqiyatli yakunlangan.'})
   const seconds=assignment.activeSeconds+(assignment.sessionStartedAt?Math.max(0,Math.floor((now-assignment.sessionStartedAt)/1000)):0)
   res.json({startedAt:assignment.startedAt,seconds,active:Boolean(assignment.sessionStartedAt),hintsLeft:await quota.left()})
  },
  async pause(req,res){
   const {id}=req.valid.params,assignment=await prisma.assignment.findUnique({where:{id}})
   if(!assignment)return res.status(404).json({error:'Topshiriq topilmadi'})
   if(!assignment.sessionStartedAt)return res.json({seconds:assignment.activeSeconds,active:false})
   const elapsed=sessionSeconds(assignment,new Date())
   await prisma.assignment.updateMany({where:{id,sessionStartedAt:assignment.sessionStartedAt},data:{activeSeconds:{increment:elapsed},sessionStartedAt:null}})
   const updated=await prisma.assignment.findUnique({where:{id},select:{activeSeconds:true}})
   res.json({seconds:updated.activeSeconds,active:false})
  },
 }
}
