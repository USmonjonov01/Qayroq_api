import { todayIn } from '../task/task.service.js'
import { toTaskView } from '../task/task.view.js'
import { createAttemptService } from './attempt.service.js'
export const createAttemptController=({prisma,ai,timeZone,verdictJob=null})=>{
 const service=createAttemptService({prisma,ai,timeZone})
 // O'tilmaguncha yashirin test nomi ko'rsatilmaydi: nomning o'zi javobni aytib qo'yadi.
 const mask=(tests,passed)=>passed?tests:tests.map((t,i)=>t.hidden?{...t,name:`Yashirin test ${i+1}`}:t)
 const sendResult=async(res,id)=>{
  const assignment=await prisma.assignment.findUnique({where:{id},include:{task:{include:{testCases:{where:{hidden:false},take:3}}},attempts:{orderBy:{submittedAt:'desc'}}}})
  if(!assignment?.attempts?.length)return res.status(404).json({error:'Natija topilmadi'})
  const latest=assignment.attempts[0]
  const {seconds,leaves,pastes,passed,testResults,review,question,explanation,feedback,understood,weakness,id:attemptId,hints}=latest
  res.json({task:toTaskView(assignment,todayIn(timeZone)),attempt:{id:attemptId,seconds,leaves,pastes,answer:latest.answer,explanation},
   attempts:assignment.attempts.map((a)=>({id:a.id,seconds:a.seconds,passed:a.passed,submittedAt:a.submittedAt,answer:a.answer,explanation:a.explanation,testResults:mask(a.testResults,a.passed)})),
   result:{passed,tests:mask(testResults,passed),feedback,understood,weakness,review,question,explanation,explained:explanation!==null,hints:hints??[]}})
 }
 return {
  async submit(req,res){
   await service.submit(req.valid.params.id,req.valid.body)
   // Javob kutilmaydi: hammasi bajarilgan bo'lsa, kun xulosasi fonda yoziladi.
   verdictJob?.ensure()
   await sendResult(res,req.valid.params.id)
  },
  async analyze(req,res){await service.analyze(req.valid.params.id,req.valid.body.attemptId);await sendResult(res,req.valid.params.id)},
  async result(req,res){await sendResult(res,req.valid.params.id)},
  async explain(req,res){res.json(await service.explain(req.valid.params.id,req.valid.body.explanation,req.valid.body.attemptId))},
  async hint(req,res){res.json(await service.hint(req.valid.params.id,req.valid.body.answer))},
 }
}
