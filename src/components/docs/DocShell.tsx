import type { ReactNode } from 'react'
import { PageHeader, pageColumn } from '@/components/ui/page-header'

interface DocSection {
  id: string
  title: string
  body: ReactNode
}

interface DocShellProps {
  title: string
  /** 고친 날(YYYY-MM-DD) */
  updated: string
  /** 목차 앞 머리글(선택) */
  intro?: ReactNode
  sections: DocSection[]
}

const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return `${y}. ${m}. ${d}.`
}

/**
 * 정보 문서 틀(도움말 · 약관 · 개인정보) — 제목 · 고친 날 · 목차 · 본문, 읽기 폭 680px.
 * 머리만 점 모눈(구역 머리), 본문 뒤에는 깔지 않는다.
 */
export function DocShell({ title, updated, intro, sections }: DocShellProps) {
  return (
    <article className="animate-paper-in">
      <PageHeader
        width="read"
        title={title}
        sub={
          <span className="text-sm text-ink-faint">
            고친 날 <time dateTime={updated}>{fmtDate(updated)}</time>
          </span>
        }
      />

      <div className={`${pageColumn('read')} py-8 md:py-12`}>
        {intro && <div className="mb-8 text-[15px] leading-[1.8] text-ink-soft md:text-base">{intro}</div>}

        <nav aria-label="목차" className="rounded-[20px] border border-line bg-card p-4 shadow-paper md:p-5">
          <ol className="grid gap-0.5">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="flex min-h-11 items-center gap-3 rounded-[14px] px-2 text-[15px] font-bold text-ink transition-colors hover:bg-paper-sunk"
                >
                  <span aria-hidden="true" className="w-5 shrink-0 text-right font-display text-sm text-ink-faint">
                    {i + 1}
                  </span>
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-10">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-24">
              <h2 id={`${s.id}-h`} className="flex items-baseline gap-3 text-xl font-bold text-ink md:text-[22px]">
                <span aria-hidden="true" className="font-display text-base text-ink-faint">{i + 1}</span>
                {s.title}
              </h2>
              <div className="mt-3 space-y-3 text-[15px] leading-[1.8] text-ink-soft md:text-base">{s.body}</div>
            </section>
          ))}
        </div>
      </div>
    </article>
  )
}
