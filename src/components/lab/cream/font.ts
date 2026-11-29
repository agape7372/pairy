import { Gowun_Batang } from 'next/font/google'

/** 제목 글꼴(페이지의 첫 그림 문턱 스크립트와 CreamHome 이 같이 쓴다) */
export const display = Gowun_Batang({ weight: ['400', '700'], preload: false, display: 'swap', variable: '--font-cream-display' })

/** 제목 글꼴이 오면(최대 0.5초) 히어로 연출을 연다. 하이드레이션을 기다리지 않게 HTML 에서 바로 돈다 */
export const READY_GATE = `(function(){var r=document.getElementById('cream-root');if(!r)return;function go(){r.setAttribute('data-ready','')}setTimeout(go,500);try{document.fonts.load(${JSON.stringify(`700 40px ${display.style.fontFamily}`)},'페어틀둘이같채워요').then(go,go)}catch(e){go()}})()`
