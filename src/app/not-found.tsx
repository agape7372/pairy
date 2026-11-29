import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { StatusBlock } from '@/components/docs/StatusBlock'

export default function NotFound() {
  return (
    <StatusBlock
      code="404"
      title="없는 페이지예요"
      action={
        <Button asChild size="lg">
          <Link href="/">홈으로</Link>
        </Button>
      }
    />
  )
}
