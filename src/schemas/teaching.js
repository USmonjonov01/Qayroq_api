// AI ustoz javobni aytib qo'ymasligi uchun: barcha promptlarga qo'shiladigan qoida va kod filtri.
export const TEACHING_RULE = `ENG MUHIM QOIDA: javobni aytma. O'quvchi o'zi topishi kerak.
Yozma: kod yoki kod parchasi; qo'shilishi kerak bo'lgan aniq qiymat, shart, operator, argument yoki metod; "... qo'sh", "... o'rniga ... yoz", "... ishlat" kabi tayyor ko'rsatma; OUTPUT topshirig'ida to'g'ri chiqish yoki uning biror qatori.
Yoz: qaysi vaziyatda fikrlashi buzilayotgani, shu joyga oid JavaScript yoki React qoidasi umumiy tilda (nima uchun shunday ishlaydi) va uni yechimga o'zi olib boradigan savol.
Misol. Yomon: "reduce ga boshlang'ich qiymat 0 bering". Yaxshi: "Massivda element bo'lmasa, yig'ishni nimadan boshlaysiz?"`

// Faqat aniq kod belgilari: metod nomini eslash ("reduce", "map()") kod hisoblanmaydi.
const CODE = [
  /```/,
  /=>\s*[\w({["'`[]/,
  /\b(const|let|var)\s+[\w$]+\s*=/,
  /\breturn\s+[\w$.]*[([;]/,
  /\.[a-zA-Z]+\([^()\n]*[\w'"\]}][^()\n]*\)/,
  /\b(if|for|while)\s*\([^)\n]*(===|!==|[<>]=?|&&|\|\||\+\+)[^)\n]*\)/,
]

export const revealsCode = (value) => CODE.some((pattern) => pattern.test(value))
