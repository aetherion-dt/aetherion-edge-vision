export const languages=['ko','en','ja']
export const languageFor=s=>languages.includes(s?.slice(0,2))?s.slice(0,2):'en'
export function translate(lang) {
  const i=languages.indexOf(languageFor(lang))
  return (key,...values)=>{
    const text=key
    if(!text)throw new Error('Missing translation '+key)
    return text[i].replace(/\{(\d+)\}/g,(_,n)=>values[+n]??'')
  }
}
