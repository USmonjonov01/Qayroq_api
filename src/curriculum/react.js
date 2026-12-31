// React yo'li. React kodi serverda ishga tushmaydi, shuning uchun misollarda output yo'q.
const uz = (title, id) => ({ title, url: `https://www.youtube.com/watch?v=${id}`, lang: 'uz' })
const doc = (title, path) => ({ title, url: `https://react.dev/${path}` })
const ex = (title, code, note) => ({ title, code, note })

export const REACT_TOPICS = [
  {
    title: 'Komponent va props',
    intro: "Komponent: UI qaytaradigan funksiya. Props unga tashqaridan beriladigan argument.",
    points: ['Komponent nomi katta harfdan boshlanadi.', 'Props faqat o\'qiladi.', '{ } ichida istalgan JavaScript ifodasi.'],
    examples: [
      ex('Props', "function Hello({ name }) {\n  return <h1>Salom, {name}</h1>\n}\n\n<Hello name=\"Aziz\" />", 'Ekranda: Salom, Aziz'),
      ex('children', "function Card({ children }) {\n  return <div className=\"card\">{children}</div>\n}", 'Teg ichidagi narsa children bo\'lib keladi.'),
    ],
    videos: [uz('React Component', 'NwuiC6jRvG0'), uz('Props', 'G2pSGGZf8-8')], doc: doc('Props uzatish', 'learn/passing-props-to-a-component'),
  },
  {
    title: 'State va hodisalar',
    intro: "State o'zgarsa, React komponentni qayta chizadi. Oddiy o'zgaruvchi buni qilmaydi.",
    points: ['const [value, setValue] = useState(boshlang\'ich)', 'Eski qiymatga bog\'liq bo\'lsa, setValue((v) => v + 1).', 'onClick ga funksiya bering, chaqiruvni emas.'],
    examples: [
      ex('Counter', "const [count, setCount] = useState(0)\n\n<button onClick={() => setCount(count + 1)}>{count}</button>", 'Har bosishda 1 ga oshadi.'),
      ex('Ketma-ket yangilash', "setCount((c) => c + 1)\nsetCount((c) => c + 1)", '2 ga oshadi. setCount(count + 1) ikki marta yozilsa, 1 ga oshardi.'),
    ],
    videos: [uz('State', 'doOMKMqS4wU'), uz('useState() hook', 'OE9lrYhJBms')], doc: doc('State', 'learn/state-a-components-memory'),
  },
  {
    title: "Ro'yxat va key",
    intro: "Massiv map bilan elementlarga aylanadi. key React'ga qaysi qator qaysiligini aytadi.",
    points: ['key barqaror va takrorlanmas bo\'lsin (id).', 'Indeksni key qilish o\'chirishda xato beradi.', 'O\'chirish: filter bilan yangi massiv.'],
    examples: [
      ex('map', "<ul>\n  {todos.map((t) => <li key={t.id}>{t.text}</li>)}\n</ul>", 'Har bir element uchun bitta li.'),
      ex("O'chirish", "setTodos(todos.filter((t) => t.id !== id))", 'Eski massivni o\'zgartirmang.'),
    ],
    videos: [uz("Ma'lumotlarni list ko'rinishda chiqarish", '1Ie538-eqjg'), uz('Delete items', 'eec2piB_Y4o')], doc: doc("Ro'yxatlar", 'learn/rendering-lists'),
  },
  {
    title: 'Formalar',
    intro: "Boshqariladigan input: qiymati state'da turadi.",
    points: ['value va onChange birga yoziladi.', 'onSubmit da event.preventDefault().', 'Yuborilgach state\'ni tozalang.'],
    examples: [
      ex('Input', "const [text, setText] = useState('')\n\n<input value={text} onChange={(e) => setText(e.target.value)} />", 'Har harfda state yangilanadi.'),
      ex('Submit', "function submit(e) {\n  e.preventDefault()\n  if (!text.trim()) return\n  onAdd(text)\n  setText('')\n}", 'Bo\'sh qiymat yuborilmaydi.'),
    ],
    videos: [uz('Event Form', 'yErU9Fq1Fx8'), uz('OnChange Event', '23aIf0xgI_U')], doc: doc('Inputga javob berish', 'learn/reacting-to-input-with-state'),
  },
  {
    title: 'useEffect',
    intro: "useEffect komponentni tashqi dunyo bilan moslaydi: taymer, so'rov, obuna.",
    points: ['[] : faqat bir marta. [id] : id o\'zgarganda.', 'return ichida tozalash funksiyasi.', 'Hisoblab bo\'ladigan qiymat uchun effect kerak emas.'],
    examples: [
      ex('Taymer', "useEffect(() => {\n  const id = setInterval(() => setSec((s) => s + 1), 1000)\n  return () => clearInterval(id)\n}, [])", 'Tozalanmasa, taymerlar ko\'payib ketadi.'),
      ex('Dependency', "useEffect(() => {\n  document.title = `${count} ta`\n}, [count])", 'count o\'zgarganda ishlaydi.'),
    ],
    videos: [uz('useEffect nega kerak?', 'Zi7HQP7w5oM'), uz('Dependency array', 'pWjC9rzNBR4')], doc: doc('Effectlar', 'learn/synchronizing-with-effects'),
  },
  {
    title: 'Custom hook',
    intro: "Takrorlanadigan hook mantig'i use bilan boshlanadigan funksiyaga chiqariladi.",
    points: ['Nomi use bilan boshlanadi.', 'Har chaqiruvning state\'i alohida.', 'Hook faqat komponent yoki hookning yuqori qismida chaqiriladi.'],
    examples: [
      ex('useToggle', "function useToggle(start = false) {\n  const [on, setOn] = useState(start)\n  const toggle = () => setOn((v) => !v)\n  return [on, toggle]\n}", 'const [open, toggleOpen] = useToggle()'),
      ex('useDebounce', "function useDebounce(value, ms) {\n  const [result, setResult] = useState(value)\n  useEffect(() => {\n    const id = setTimeout(() => setResult(value), ms)\n    return () => clearTimeout(id)\n  }, [value, ms])\n  return result\n}", 'Yozish to\'xtagach qiymat yangilanadi.'),
    ],
    videos: [uz('useFetch() custom hook', 'PV8AzNbeR_0')], doc: doc('Custom hooklar', 'learn/reusing-logic-with-custom-hooks'),
  },
  {
    title: 'useReducer va context',
    intro: "useReducer murakkab state'ni bitta joyda boshqaradi, context uni props'siz pastga yetkazadi.",
    points: ['reducer(state, action) yangi state qaytaradi.', 'Reducer eski state\'ni o\'zgartirmaydi.', 'useContext eng yaqin Provider qiymatini oladi.'],
    examples: [
      ex('Reducer', "function reducer(state, action) {\n  switch (action.type) {\n    case 'add': return { count: state.count + 1 }\n    default: return state\n  }\n}", 'dispatch({ type: \'add\' })'),
      ex('Context', "const Theme = createContext('light')\n\n<Theme.Provider value=\"dark\">\n  <Page />\n</Theme.Provider>\n\nconst theme = useContext(Theme)", 'Page ichidagi istalgan komponent o\'qiydi.'),
    ],
    videos: [uz('useReducer() hook', 'eeOpgp-A7tE')], doc: doc('Reducer va context', 'learn/scaling-up-with-reducer-and-context'),
  },
  {
    title: 'React Router',
    intro: "URL ga qarab qaysi sahifa ko'rinishini router hal qiladi.",
    points: ['Route: path va element.', 'Link sahifani qayta yuklamasdan o\'tadi.', 'Outlet ichki route chiqadigan joy.'],
    examples: [
      ex('Routes', "<Routes>\n  <Route path=\"/\" element={<Layout />}>\n    <Route index element={<Home />} />\n    <Route path=\"users/:id\" element={<User />} />\n  </Route>\n</Routes>", ':id o\'zgaruvchi qism.'),
      ex('useParams', "const { id } = useParams()", '/users/7 da id = \'7\' (satr).'),
    ],
    videos: [uz('React Router DOM kirish', 'y5_VvS3Y3VE'), uz('Nested Route', 'q0FEzY3ucJU')], doc: { title: 'React Router hujjati', url: 'https://reactrouter.com/' },
  },
]
