// JavaScript yo'li: ALGORITHM, OUTPUT va REVIEW topshiriqlari shu tartibda boradi.
// Misollardagi output test bilan tekshiriladi (test/curriculum.test.js).
const playlist = { title: "JavaScript darslari (o'zbekcha pleylist)", url: 'https://www.youtube.com/playlist?list=PLNS3PujVHR-ay0HpqbsPWccgEhJZk6K9u', lang: 'uz' }
const uz = (title, id) => ({ title, url: `https://www.youtube.com/watch?v=${id}`, lang: 'uz' })
const en = (title, id) => ({ title, url: `https://www.youtube.com/watch?v=${id}`, lang: 'en' })
const doc = (title, slug) => ({ title, url: `https://uz.javascript.info/${slug}` })
const ex = (title, code, output, note) => ({ title, code, output, note })

export const JS_TOPICS = [
  {
    title: 'Turlar va solishtirish', kyu: 8,
    intro: "Har bir qiymatning turi bor. Xatolarning ko'pi turlar jimgina aralashib ketganidan chiqadi.",
    points: ["=== turini ham tekshiradi, == esa avval o'giradi.", "+ satr bilan ulaydi, - esa songa o'giradi.", "0, '', null, undefined, NaN shartda false hisoblanadi."],
    examples: [
      ex("+ va - har xil ishlaydi", "console.log('5' + 1)\nconsole.log('5' - 1)", '51\n4', "Birinchisi ulaydi, ikkinchisi ayiradi."),
      ex('== va ===', "console.log(0 == '')\nconsole.log(0 === '')", 'true\nfalse', "Doim === ishlating."),
      ex('?? va ||', "const count = 0\nconsole.log(count || 10)\nconsole.log(count ?? 10)", '10\n0', "|| nolni ham bo'sh deb biladi, ?? faqat null va undefined ni."),
    ],
    videos: [playlist], doc: doc("Ma'lumot turlari", 'types'),
  },
  {
    title: 'Shart va sikllar', kyu: 8,
    intro: "if qaror qiladi, sikl takrorlaydi. Deyarli har bir algoritm shu ikkisidan quriladi.",
    points: ['for: necha marta aylanishi ma\'lum bo\'lsa.', 'Natijani sikldan oldin ochilgan o\'zgaruvchiga yig\'asiz.', 'continue o\'tkazib yuboradi, break to\'xtatadi.'],
    examples: [
      ex("Yig'indi", "let sum = 0\nfor (let i = 1; i <= 4; i++) sum += i\nconsole.log(sum)", '10', 'sum sikldan tashqarida turadi.'),
      ex('Juftlarni sanash', "let count = 0\nfor (const n of [1, 2, 3, 4]) {\n  if (n % 2 === 0) count++\n}\nconsole.log(count)", '2', '% qoldiqni beradi.'),
      ex('break', "for (const n of [3, 7, 9]) {\n  if (n > 5) {\n    console.log(n)\n    break\n  }\n}", '7', 'Birinchi topilganda to\'xtaydi.'),
    ],
    videos: [playlist], doc: doc('while va for', 'while-for'),
  },
  {
    title: 'Funksiyalar', kyu: 8,
    intro: "Funksiya: kirish olib, natija qaytaradigan qayta ishlatiladigan bo'lak.",
    points: ['return bo\'lmasa, natija undefined.', 'Standart qiymat faqat argument undefined bo\'lsa ishlaydi.', 'console.log ko\'rsatadi, return qaytaradi: bu boshqa-boshqa.'],
    examples: [
      ex('return unutilsa', "function double(n) {\n  n * 2\n}\nconsole.log(double(4))", 'undefined', 'Hisoblandi, lekin qaytarilmadi.'),
      ex('Standart qiymat', "const hello = (name = 'mehmon') => `Salom, ${name}`\nconsole.log(hello())\nconsole.log(hello(null))", 'Salom, mehmon\nSalom, null', 'null ham qiymat.'),
      ex('Funksiya argument sifatida', "const run = (fn, x) => fn(x)\nconsole.log(run((n) => n + 1, 5))", '6', 'map, filter shunday ishlaydi.'),
    ],
    videos: [uz('Functions', 'BLItSQ30JqI'), playlist], doc: doc('Funksiyalar', 'function-basics'),
  },
  {
    title: 'Satrlar', kyu: 8,
    intro: "Satr o'zgarmaydi: har bir metod yangi satr qaytaradi.",
    points: ['str[i] bitta belgi, str.length uzunlik.', 'split satrni massivga, join massivni satrga aylantiradi.', "Solishtirishdan oldin toLowerCase() qiling."],
    examples: [
      ex("Satr o'zgarmaydi", "const s = 'salom'\ns.toUpperCase()\nconsole.log(s)", 'salom', 'Natijani saqlamasangiz, yo\'qoladi.'),
      ex('Teskari aylantirish', "console.log('abc'.split('').reverse().join(''))", 'cba', 'split, reverse, join.'),
      ex('slice', "console.log('qayroq'.slice(0, 3))\nconsole.log('qayroq'.slice(-3))", 'qay\nroq', 'Manfiy son oxiridan sanaydi.'),
    ],
    videos: [playlist], doc: doc('Satrlar', 'string'),
  },
  {
    title: 'Massiv asoslari', kyu: 7,
    intro: "Massiv: tartibli ro'yxat. Qaysi metod aslini o'zgartirishini bilish shart.",
    points: ['push, pop, splice, sort, reverse aslini o\'zgartiradi.', 'slice, concat, toSorted yangisini beradi.', 'sort() standart holda sonlarni satr sifatida tartiblaydi.'],
    examples: [
      ex('sort tuzog\'i', "console.log([10, 2, 1].sort().join())\nconsole.log([10, 2, 1].sort((a, b) => a - b).join())", '1,10,2\n1,2,10', 'Sonlar uchun doim (a, b) => a - b.'),
      ex('slice va splice', "const a = [1, 2, 3]\nconsole.log(a.slice(1).join(), a.length)\na.splice(1)\nconsole.log(a.length)", '2,3 3\n1', 'splice kesib oladi.'),
      ex('Oxirgi element', "const a = [4, 5, 6]\nconsole.log(a.at(-1))\nconsole.log(a[a.length])", '6\nundefined', 'Indeks 0 dan boshlanadi.'),
    ],
    videos: [uz('Array (massivlar) haqida', 'Q_HBl437i5o'), playlist], doc: doc('Massivlar', 'array'),
  },
  {
    title: 'map, filter, find', kyu: 7,
    intro: "Sikl yozmasdan massivni o'zgartirish, saralash va qidirish.",
    points: ['map: har biridan yangi element, uzunlik o\'zgarmaydi.', 'filter: shartga mos hammasi, find: birinchisi.', 'some va every true yoki false qaytaradi.'],
    examples: [
      ex('map va filter', "const n = [1, 2, 3]\nconsole.log(n.map((x) => x * 10).join())\nconsole.log(n.filter((x) => x > 1).join())", '10,20,30\n2,3', 'Asl massiv o\'zgarmaydi.'),
      ex('find topa olmasa', "console.log([1, 2].find((x) => x > 5))\nconsole.log([1, 2].filter((x) => x > 5).length)", 'undefined\n0', 'find undefined, filter bo\'sh massiv.'),
      ex('map + parseInt tuzog\'i', "console.log(['1', '2', '3'].map(parseInt).join())", '1,NaN,NaN', 'map indeksni ham uzatadi.'),
    ],
    videos: [en('Map, Filter va Reduce', '8MoElay6dWU'), playlist], doc: doc('Massiv metodlari', 'array-methods'),
  },
  {
    title: 'reduce', kyu: 7,
    intro: "reduce massivni bitta natijaga yig'adi: son, satr yoki obyekt.",
    points: ['(yig\'uvchi, element) => yangi yig\'uvchi.', 'Ikkinchi argument boshlang\'ich qiymat.', 'Boshlang\'ich qiymatsiz bo\'sh massivda xato beradi.'],
    examples: [
      ex("Yig'indi", "console.log([1, 2, 3].reduce((sum, x) => sum + x, 0))", '6', '0 dan boshlaydi.'),
      ex('Eng kattasi', "console.log([4, 9, 2].reduce((max, x) => (x > max ? x : max), -Infinity))", '9', 'Har qadamda kattasi qoladi.'),
      ex("Bo'sh massiv", "console.log([].reduce((s, x) => s + x, 0))", '0', 'Boshlang\'ich qiymat qutqaradi.'),
    ],
    videos: [en('Map, Filter va Reduce', '8MoElay6dWU')], doc: doc('Massiv metodlari', 'array-methods'),
  },
  {
    title: 'Obyektlar bilan sanash va guruhlash', kyu: 7,
    intro: "Obyekt kalit bo'yicha darhol topadi. Sanash va guruhlash masalalarining asosi shu.",
    points: ['obj[key] o\'zgaruvchidagi nom bilan murojaat.', '(acc[key] || 0) + 1: sanash formulasi.', 'Object.keys, values, entries bilan aylanasiz.'],
    examples: [
      ex('Harflarni sanash', "const count = {}\nfor (const c of 'aba') count[c] = (count[c] || 0) + 1\nconsole.log(count.a, count.b)", '2 1', 'Yo\'q kalit undefined, shuning uchun || 0.'),
      ex('Guruhlash', "const groups = {}\nfor (const n of [1, 2, 3]) {\n  const key = n % 2 ? 'toq' : 'juft'\n  ;(groups[key] ||= []).push(n)\n}\nconsole.log(groups['toq'].join())", '1,3', 'Kalit bo\'lmasa, avval bo\'sh massiv.'),
      ex('entries', "for (const [k, v] of Object.entries({ x: 1, y: 2 })) console.log(k + v)", 'x1\ny2', 'Juftlik bo\'lib keladi.'),
    ],
    videos: [playlist], doc: doc('Obyektlar', 'object'),
  },
  {
    title: 'Havola va nusxa', kyu: 7,
    intro: "Obyekt va massiv o'zgaruvchida emas, unga havola saqlanadi. React'dagi ko'p xatolar shundan.",
    points: ['b = a nusxa emas, bitta obyektning ikkinchi nomi.', '{ ...a } faqat birinchi qatlamni nusxalaydi.', 'Ikki bir xil ko\'rinishli obyekt teng emas.'],
    examples: [
      ex('Bitta obyekt, ikki nom', "const a = { n: 1 }\nconst b = a\nb.n = 2\nconsole.log(a.n)", '2', 'b orqali a ham o\'zgardi.'),
      ex('Sayoz nusxa', "const a = { list: [1] }\nconst b = { ...a }\nb.list.push(2)\nconsole.log(a.list.length)", '2', 'Ichki massiv hali umumiy.'),
      ex('Tenglik', "console.log([1] === [1])", 'false', 'Havolalar boshqa.'),
    ],
    videos: [playlist], doc: doc("Obyektni nusxalash", 'object-copy'),
  },
  {
    title: 'Closure va scope', kyu: 6,
    intro: "Ichki funksiya tashqaridagi o'zgaruvchini eslab qoladi, tashqi funksiya tugagan bo'lsa ham.",
    points: ['let va const blok ichida yashaydi.', 'Closure qiymatni emas, o\'zgaruvchining o\'zini eslaydi.', 'var bilan sikl: hamma funksiya bitta o\'zgaruvchini ko\'radi.'],
    examples: [
      ex('Hisoblagich', "function counter() {\n  let n = 0\n  return () => ++n\n}\nconst next = counter()\nnext()\nconsole.log(next())", '2', 'n chaqiruvlar orasida saqlanadi.'),
      ex('var tuzog\'i', "const f = []\nfor (var i = 0; i < 3; i++) f.push(() => i)\nconsole.log(f[0]())", '3', 'Bitta umumiy i.'),
      ex('let bilan', "const f = []\nfor (let i = 0; i < 3; i++) f.push(() => i)\nconsole.log(f[0]())", '0', 'Har aylanishda yangi i.'),
    ],
    videos: [en('Closures 13 daqiqada', '47SPG8TvUXA')], doc: doc("O'zgaruvchi doirasi, yopilish", 'closure'),
  },
  {
    title: 'Asinxronlik va event loop', kyu: 6,
    intro: "JavaScript bir vaqtda bitta ish qiladi. Kutadigan ishlar navbatga turadi.",
    points: ['Avval oddiy (sinxron) kod tugaydi.', 'Keyin Promise navbati, undan keyin setTimeout.', 'await dan keyingi qism Promise navbatiga o\'tadi.'],
    examples: [
      ex('Tartib', "setTimeout(() => console.log('timeout'), 0)\nPromise.resolve().then(() => console.log('promise'))\nconsole.log('sync')", 'sync\npromise\ntimeout', 'Promise setTimeout dan oldin.'),
      ex('await', "async function run() {\n  console.log(1)\n  await null\n  console.log(3)\n}\nrun()\nconsole.log(2)", '1\n2\n3', 'await funksiyani vaqtincha qoldiradi.'),
      ex('async natijasi', "const get = async () => 5\nconsole.log(get() instanceof Promise)\nget().then((v) => console.log(v))", 'true\n5', 'async doim Promise qaytaradi.'),
    ],
    videos: [en('Event loop qanday ishlaydi', 'WNrHrwm1wkU')], doc: doc('Event loop', 'event-loop'),
  },
]
