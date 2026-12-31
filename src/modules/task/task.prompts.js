// Topshiriq yaratish uchun promptlar. Daraja qoidalarini shu yerdan o'zgartirasiz.
export const SYSTEM = `Sen frontend dasturchi uchun mashq tuzuvchisan. U junior darajada; fundamental bilimini mustahkamlamoqchi.
title, description, topic faqat o'zbek tilida (lotin) yozilsin, sarlavha ham inglizcha bo'lmasin. Kod va identifikatorlar ingliz tilida.
ALGORITHM, OUTPUT va REVIEW faqat sof JavaScript: import, require, DOM, fetch, sana va tasodifiy son ishlatma.
Kod haqiqiy qator uzilishlari bilan yozilsin.
description faqat NIMA qilish kerakligini aytsin: yechish usuli, metod yoki algoritm nomi, qadamlar va starter ichida yechimga ishora bo'lmasin.`

// Qiyinlik mavzu ichida asta oshadi. Yangi mavzu yana 1-qadamdan boshlanadi.
const STEPS = {
  1: "Qadam 1/3 (juda oson): darsdagi misolni to'g'ridan-to'g'ri qo'llash. Bitta g'oya, 1-2 amal, tuzoq va murakkab chegaraviy holat yo'q.",
  2: "Qadam 2/3 (oson): 2-3 amalni birlashtirish, bitta chegaraviy holat.",
  3: "Qadam 3/3 (o'rta): shu mavzuning bitta nozik joyi va chegaraviy holatlar. Rekursiya yoki optimallashtirish talab qilinmasin.",
}

const testsRule = `testCases: kamida 6 ta, ularning 3 tasi hidden: true (chegaraviy holatlar). input — argumentlar massivi, expected — JSON qiymat (undefined, NaN, funksiya bo'lmasin). Funksiya sinxron bo'lsin.`

const rules = {
  ALGORITHM: () => `type ALGORITHM.
functionName — yechim funksiyasining nomi. starter — faqat bo'sh funksiya. solution — to'liq to'g'ri funksiya.
${testsRule}`,

  REVIEW: () => `type REVIEW.
solution — to'g'ri funksiya. starter — ishonarli, toza ko'rinadigan, lekin bitta xatoli funksiya.
Xato ochiq (hidden: false) testlarning hammasidan o'tsin va kamida bitta hidden testda yiqilsin.
Kodda birorta ham izoh bo'lmasin, o'zgaruvchi nomlari bilan ham ishora qilma.
description funksiya nima qilishi kerakligini aytsin, xato qayerdaligini aytmasin.
Kod talab qilingan hamma qadamni bajarsin: biror qadamni butunlay tashlab ketish xato hisoblanmaydi.
Xato shu mavzuga oid bitta joyda bo'lsin va qaytariladigan qiymatda ko'rinsin.
${testsRule}`,

  OUTPUT: (step) => `type OUTPUT.
starter — ${step === 1 ? '4-8' : step === 2 ? '6-12' : '8-16'} qatorli, izohsiz kod${step === 1 ? ', bitta g\'oya, chalg\'ituvchi joy yo\'q' : ', shu mavzuga oid bitta chalg\'ituvchi joy'}. Faqat console.log bilan primitiv qiymat (son, satr, boolean, undefined) chiqarsin.
description — "Bu kod nima chiqaradi?" kabi savol, kodni takrorlama. solution — kutilgan chiqish, har qator alohida.`,

  REACT: () => `type REACT.
starter — faqat import, komponent nomi va bo'sh tana (TODO izohi bilan); state, handler va JSX ni o'quvchi yozadi, solution — to'liq yechim, rubric — kodni o'qib "ha/yo'q" deb tekshirsa bo'ladigan 3-6 ta aniq mezon.`,
}

export const buildPrompt = ({ type, topic, step, known = [], avoid = [] }) =>
  [
    rules[type](step),
    `Mavzu: ${topic.title}. Topshiriq aynan shu mavzuni mashq qildirsin. ${topic.intro} ${topic.points.join(' ')}`,
    STEPS[step],
    known.length ? `O'quvchi oldin o'tgan mavzular: ${known.join(', ')}.` : "Bu o'quvchining birinchi mavzusi.",
    "Yechish uchun shu va oldingi mavzulardan boshqa bilim kerak bo'lmasin.",
    'minutes — yechishga beriladigan real vaqt. topic — mavzu nomi.',
    avoid.length ? `Bu topshiriqlarga o'xshamasin: ${avoid.join('; ')}` : '',
  ]
    .filter(Boolean)
    .join('\n')

export const JUDGE_SYSTEM = `Sen kod mashqlarini tekshiruvchisan. Berilgan funksiyada ataylab qo'yilgan xato bor.
obvious = true faqat quyidagi qo'pol holatlarda: talabdagi asosiy qadam umuman yozilmagan (masalan saralash so'ralgan, saralash yo'q),
yoki talabga aloqasi yo'q ortiqcha amal qo'shilgan (masalan keraksiz Math.abs).
Qolgan hamma holatda obvious = false. Chegaraviy holat xatolari (bo'sh massiv, 0, manfiy son, boshlang'ich qiymat, > va >=) yaxshi mashq hisoblanadi.
reason o'zbek tilida, qisqa.`

export const buildJudgePrompt = ({ description, starter, solution }) =>
  `Talab: ${description}\n\nXatoli kod:\n${starter}\n\nTo'g'ri kod:\n${solution}`