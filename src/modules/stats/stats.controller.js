import { todayIn } from '../task/task.service.js'
import { levelLabel } from '../task/task.view.js'
import { buildStamps, buildStats, dateLabel } from './stats.service.js'
import { buildWeaknesses } from './stats.weakness.js'
const TYPES=['ALGORITHM','OUTPUT','REACT','REVIEW']
const START={ALGORITHM:8,OUTPUT:1,REACT:1,REVIEW:1}
export const createStatsController = ({prisma,timeZone}) => {
  const loadAssignments=()=>prisma.assignment.findMany({
    where:{isTest:false},
    select:{date:true,status:true,sessionHints:true,task:{select:{type:true,topic:true}},attempts:{select:{seconds:true,passed:true,pastes:true,submittedAt:true,hints:true,weakness:true,understood:true},orderBy:{submittedAt:'desc'}}},
  })
  return {
    async stats(_req,res) {
      const [assignments,verdicts]=await Promise.all([loadAssignments(),prisma.verdict.findMany({orderBy:{date:'desc'},take:10})])
      res.json({...buildStats(assignments,todayIn(timeZone)),weaknesses:buildWeaknesses(assignments),verdictHistory:verdicts.map((v)=>({date:dateLabel(v.date),text:v.text}))})
    },
    async profile(_req,res) {
      const [assignments,skills]=await Promise.all([loadAssignments(),prisma.skill.findMany()])
      const {streak}=buildStats(assignments,todayIn(timeZone)).stats
      res.json({profile:{name:'Azizbek',role:'Frontend dasturchi',streak,
        solved:assignments.filter((a)=>a.attempts?.some((x)=>x.passed)).length,
        levels:TYPES.map((type)=>{const skill=skills.find((s)=>s.type===type);return {type:type.toLowerCase(),level:levelLabel(type,skill?.level??START[type]),percent:skill?.percent??0}})},
        stamps:buildStamps(assignments.map((a)=>({...a,attempts:a.attempts.map((x)=>({...x,task:a.task}))})),skills,streak)})
    },
  }
}
