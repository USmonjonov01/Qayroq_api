// AI javoblari. AI noto'g'ri JSON berishi mumkin, shuning uchun bazaga faqat sxemadan o'tgani yoziladi.
import { z } from 'zod'
import { revealsCode } from './teaching.js'
const text=z.string().trim().min(1)
const testCase=z.object({name:text,input:z.array(z.json()),expected:z.json(),hidden:z.boolean()})
const base={topic:text,title:text.max(80),description:text,minutes:z.number().int().min(1).max(60),solution:text}
const hasHidden=(cases)=>cases.some((c)=>c.hidden)&&cases.some((c)=>!c.hidden)
const tests=z.array(testCase).min(4).refine(hasHidden,"Ochiq va yashirin test bo'lishi kerak")
export const generatedTask=z.discriminatedUnion('type',[
 z.object({...base,type:z.literal('ALGORITHM'),starter:text,functionName:text,testCases:tests}),
 z.object({...base,type:z.literal('REVIEW'),starter:text,functionName:text,testCases:tests}),
 z.object({...base,type:z.literal('OUTPUT'),starter:text}),
 z.object({...base,type:z.literal('REACT'),starter:z.string(),rubric:z.array(text).min(3)}),
])
export const bugJudgement=z.object({obvious:z.boolean(),reason:text.max(300)})
// O'quvchiga ko'rinadigan matnda kod bo'lsa, javob rad etiladi va navbatdagi provayder so'raladi.
const noCode=(schema)=>schema.refine((value)=>!revealsCode(value),'Javobda kod bor')
const review={review:text.max(1500),question:text.max(300),weakness:z.string().trim().max(200).default('')}
export const reviewResult=z.object({review:noCode(review.review),question:noCode(review.question),weakness:noCode(z.string().trim().max(200)).default('')})
export const explanationResult=z.object({understood:z.boolean(),feedback:noCode(text.max(800))})
export const rubricResult=z.object({items:z.array(z.object({name:text,passed:z.boolean()})).min(1)})
export const reactReview=z.object(review).extend(rubricResult.shape)
export const hintResult=z.object({hint:noCode(text.max(1200)),focus:noCode(text.max(200))})
export const verdictResult=z.object({text:noCode(text.max(1200)),weaknesses:z.array(z.object({position:z.number().int(),weakness:noCode(text.max(200))})).max(5).default([])})
