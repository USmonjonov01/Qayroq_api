// Topshiriq yaratish uchun promptlar. Daraja qoidalarini shu yerdan o'zgartirasiz.
export const SYSTEM = `Sen frontend dasturchi uchun mashq tuzuvchisan. U junior darajada; fundamental bilimini mustahkamlamoqchi.
title, description, topic faqat o'zbek tilida (lotin) yozilsin, sarlavha ham inglizcha bo'lmasin. Kod va identifikatorlar ingliz tilida.
ALGORITHM, OUTPUT va REVIEW faqat sof JavaScript: import, require, DOM, fetch, sana va tasodifiy son ishlatma.
Kod haqiqiy qator uzilishlari bilan yozilsin.`

const kyu = {
  8: '8 kyu: bitta oddiy amal yoki sikl',
  7: '7 kyu: massiv va satr bilan bir-ikki qadamli masala',
  6: '6 kyu: obyekt/Map bilan sanash, guruhlash, ikki bosqichli algoritm',
  5: '5 kyu: rekursiya, closure, samaradorlik talab qiladigan algoritm',
  4: '4 kyu: murakkab ma\'lumot tuzilmalari va optimallashtirish',
}

const outputLevel = {
  1: 'sintaksis va turlar: o\'zgaruvchi, solishtirish, massiv metodlari',
  2: 'scope, hoisting, closure, this',
  3: 'event loop: Promise, setTimeout, async/await tartibi',
}

const reactLevel = {
  1: 'bitta komponent: state, event, ro\'yxat',
  2: 'useEffect, boshqariladigan forma, bir nechta komponent',
  3: 'custom hook, useReducer, context yaratish',
  4: 'route arxitekturasi, context va hooklar birgalikda',
}

const reviewLevel = {
  1: 'chegaraviy holat (bo\'sh massiv, 0, manfiy son)',
  2: 'mutatsiya, havola va nusxa, falsy qiymatlar',
  3: 'closure, tartiblash va taqqoslashdagi nozik xatolar',
}

const pick = (table, level) => table[level] ?? table[Math.max(...Object.keys(table).map(Number))]

const testsRule = `testCases: kamida 6 ta, ularning 3 tasi hidden: true (chegaraviy holatlar). input — argumentlar massivi, expected — JSON qiymat (undefined, NaN, funksiya bo'lmasin). Funksiya sinxron bo'lsin.`

const rules = {
  ALGORITHM: (level) => `type ALGORITHM. Daraja: ${kyu[level] ?? kyu[7]}.
functionName — yechim funksiyasining nomi. starter — faqat bo'sh funksiya. solution — to'liq to'g'ri funksiya.
${testsRule}`,

  REVIEW: (level) => `type REVIEW. Xato turi: ${pick(reviewLevel, level)}.
solution — to'g'ri funksiya. starter — ishonarli, toza ko'rinadigan, lekin bitta yashirin xatoli funksiya.
Xato ochiq (hidden: false) testlarning hammasidan o'tsin va kamida bitta hidden testda yiqilsin.
Kodda birorta ham izoh bo'lmasin, o'zgaruvchi nomlari bilan ham ishora qilma.
Xato bir qarashda ko'rinmasin: ataylab qo'shilgan ortiqcha chaqiruv (masalan Math.abs) emas, tajribali dasturchi ham o'tkazib yuboradigan mantiqiy kamchilik bo'lsin. description funksiya nima qilishi kerakligini aytsin, xato qayerdaligini aytmasin.
Kod talab qilingan hamma qadamni bajarsin: biror qadamni butunlay tashlab ketish xato hisoblanmaydi.
Xato bitta nozik joyda bo'lsin (masalan > o'rniga >=, ?? o'rniga ||, slice chegarasi, reduce boshlang'ich qiymati) va qaytariladigan qiymatda ko'rinsin.
${testsRule}`,

  OUTPUT: (level) => `type OUTPUT. Mavzu darajasi: ${pick(outputLevel, level)}.
starter — 8-20 qatorli, izohsiz kod; kamida 2 ta chalg'ituvchi joy bo'lsin (tur o'girilishi, havola, sort, parseInt kabi), javob bir qarashda aniq bo'lmasin. Faqat console.log ishlatilsin. Primitiv qiymatlar va oddiy JSON-serializable obyektlar chiqishi mumkin; obyektlar Qayroq terminalida JSON ko'rinishida formatlanadi.
Runtime CommonJS wrapper: top-level this — module.exports, exports va module mavjud, top-level var modul doirasida qoladi, require esa xavfsizlik uchun bloklangan. process, filesystem, network, DOM, fetch va import ishlatilmasin.
description — "Bu kod nima chiqaradi?" kabi savol, kodni takrorlama. solution — kutilgan chiqish, har qator alohida.`,

  REACT: (level) => `type REACT. Daraja: ${pick(reactLevel, level)}.
starter — faqat import, komponent nomi va bo'sh tana (TODO izohi bilan); state, handler va JSX ni o'quvchi yozadi, solution — to'liq yechim, rubric — kodni o'qib "ha/yo'q" deb tekshirsa bo'ladigan 3-6 ta aniq mezon.`,
}

export const buildPrompt = ({ type, level, avoid = [] }) =>
  [
    rules[type](level),
    'minutes — yechishga beriladigan real vaqt. topic — qisqa mavzu nomi.',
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