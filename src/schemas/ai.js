// AI javoblari. AI noto'g'ri JSON berishi mumkin, shuning uchun bazaga faqat sxemadan o'tgani yoziladi.
import { z } from 'zod'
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
export const reviewResult=z.object({review:text.max(1500),question:text.max(300),weakness:z.string().trim().max(200).default('')})
export const explanationResult=z.object({understood:z.boolean(),feedback:text.max(800)})
export const rubricResult=z.object({items:z.array(z.object({name:text,passed:z.boolean()})).min(1)})
export const reactReview=reviewResult.extend(rubricResult.shape)
export const hintResult=z.object({hint:text.max(1200),focus:text.max(200)})
export const verdictResult=z.object({text:text.max(1200),weaknesses:z.array(z.object({position:z.number().int(),weakness:text.max(200)})).max(5).default([])})
