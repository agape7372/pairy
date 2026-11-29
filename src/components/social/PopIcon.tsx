'use client'

import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { pop } from '@/lib/motion'

/** 켜지는 순간 아이콘만 한 번 톡(1 → 1.18 → 1). 꺼질 때는 움직이지 않는다 */
export function PopIcon({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <motion.span className="inline-flex" variants={pop} initial={false} animate={on ? 'pop' : 'rest'}>
      {children}
    </motion.span>
  )
}
