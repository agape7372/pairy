import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WhisperComposer } from '@/components/whisper/WhisperComposer'

jest.mock('@/lib/utils/whisperSound', () => ({ playClickSound: jest.fn() }))

// 받는 사람 아이디 → sendWhisper 인자(한 사람 발송). 앞의 @ 와 공백은 걷는다
test('whisper: 받는 사람 아이디로 한 사람에게 보낸다', async () => {
  const onSend = jest.fn().mockResolvedValue(undefined)
  render(<WhisperComposer isOpen onClose={jest.fn()} onSend={onSend} />)

  const send = screen.getByRole('button', { name: '보내기' })
  await userEvent.type(screen.getByLabelText('메시지'), '안녕')
  expect(send).toBeDisabled() // 받는 사람 없으면 못 보낸다

  await userEvent.type(screen.getByLabelText('받는 사람'), '  @haru ')
  await userEvent.click(send)

  expect(onSend).toHaveBeenCalledTimes(1)
  expect(onSend).toHaveBeenCalledWith({
    receiverUsername: 'haru',
    whisperType: 'NOTICE',
    payload: { message: '안녕', gift: undefined, ephemeral: undefined, limitedQuantity: undefined },
    scheduledAt: null,
    theme: 'NIGHT',
  })
})
