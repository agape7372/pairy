'use client'

import { X, Keyboard } from 'lucide-react'
import { Modal } from '@/components/ui'
import { cn } from '@/lib/utils/cn'

interface ShortcutItem {
  keys: string[]
  description: string
}

interface ShortcutGroup {
  title: string
  shortcuts: ShortcutItem[]
}

const shortcutGroups: ShortcutGroup[] = [
  {
    title: '일반',
    shortcuts: [
      { keys: ['Ctrl', 'S'], description: '저장' },
      { keys: ['Ctrl', 'Z'], description: '되돌리기' },
      { keys: ['Ctrl', 'Shift', 'Z'], description: '다시 하기' },
      { keys: ['Ctrl', 'Y'], description: '다시 하기' },
      { keys: ['?'], description: '단축키 도움말' },
      { keys: ['Esc'], description: '고르기 풀기 · 창 닫기' },
    ],
  },
  {
    title: '크기 조절',
    shortcuts: [
      { keys: ['Ctrl', '+'], description: '확대' },
      { keys: ['Ctrl', '-'], description: '축소' },
      { keys: ['Ctrl', '0'], description: '처음 크기' },
      { keys: ['Ctrl', '1'], description: '화면에 맞춤' },
    ],
  },
  {
    title: '고른 것',
    shortcuts: [
      { keys: ['↑', '↓', '←', '→'], description: '칸 안에서 그림 옮기기' },
      { keys: ['Shift', '↑↓←→'], description: '그림 크게 옮기기' },
      { keys: ['Delete'], description: '고른 그림 · 스티커 지우기' },
    ],
  },
  {
    title: '내보내기',
    shortcuts: [
      { keys: ['Ctrl', 'E'], description: '내보내기' },
    ],
  },
]

interface KeyboardShortcutsModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function KeyboardShortcutsModal({ isOpen, onClose }: KeyboardShortcutsModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="키보드 단축키"
      showClose={false}
      className="max-w-lg max-h-[80vh] p-0 rounded-2xl overflow-hidden shadow-paper"
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between p-4 border-b border-line">
        <div className="flex items-center gap-2">
          <Keyboard className="w-5 h-5 text-ink-soft" aria-hidden="true" />
          <h2 className="text-lg font-bold text-ink">
            키보드 단축키
          </h2>
        </div>
        <button
          onClick={onClose}
          className="p-2 text-ink-soft hover:bg-paper-sunk rounded-lg transition-colors"
          aria-label="닫기"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* 내용 */}
      <div className="p-4 overflow-y-auto max-h-[calc(80vh-80px)]">
        <div className="space-y-6">
          {shortcutGroups.map((group) => (
            <div key={group.title}>
              <h3 className="text-sm font-semibold text-ink-soft uppercase tracking-wider mb-3">
                {group.title}
              </h3>
              <div className="space-y-2">
                {group.shortcuts.map((shortcut, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between py-2 px-3 bg-paper-sunk rounded-lg"
                  >
                    <span className="text-sm text-ink">{shortcut.description}</span>
                    <div className="flex items-center gap-1">
                      {shortcut.keys.map((key, keyIndex) => (
                        <span key={keyIndex} className="flex items-center">
                          <kbd
                            className={cn(
                              'px-2 py-1 text-xs font-mono font-medium rounded',
                              'bg-card border border-line shadow-sm text-ink'
                            )}
                          >
                            {key}
                          </kbd>
                          {keyIndex < shortcut.keys.length - 1 && (
                            <span className="mx-1 text-ink-faint">+</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

      </div>
    </Modal>
  )
}
