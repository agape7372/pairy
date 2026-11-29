/**
 * 그림 dataURL 을 webp 로 다시 구워 브라우저 저장 공간(localStorage)을 덜 먹게 한다.
 * maxSize 를 주면 긴 변을 그 안으로 줄인다. 더 작아질 때만 바꾸고, 실패하면 원본을 돌려준다.
 */
export async function shrinkImage(dataUrl: string, maxSize?: number): Promise<string> {
  try {
    const img = new window.Image()
    img.src = dataUrl
    await img.decode()
    const ratio = maxSize ? Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight)) : 1
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * ratio)
    canvas.height = Math.round(img.naturalHeight * ratio)
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height)
    const webp = canvas.toDataURL('image/webp', 0.9)
    return webp.startsWith('data:image/webp') && webp.length < dataUrl.length ? webp : dataUrl
  } catch {
    return dataUrl
  }
}

/** File → dataURL */
export function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('파일을 읽지 못했어요'))
    reader.readAsDataURL(file)
  })
}
