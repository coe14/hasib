import {resolveLocale, getDirection, label} from '@hasib/shared/locale'
import {messages} from '@hasib/shared/media'
export {messages}

export let locale='en'
export function setLocale(code){
  locale=resolveLocale(code)
  document.documentElement.lang=locale
  document.documentElement.dir=getDirection(locale)
  document.title='Solara · '+messages[locale].library
  try{localStorage.setItem('solara.locale',locale)}catch{}
}
export const t=key=>label(messages,locale,key)
if(typeof document!=='undefined'){
  let preferred
  try{preferred=localStorage.getItem('solara.locale')}catch{}
  setLocale(preferred||navigator.language.split('-')[0])
}
