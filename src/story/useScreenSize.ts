// 画面の大きさ（向きを変えたとき・ブラウザの帯が出入りしたときも追う）。絵の寄る位置の計算に使う（M22）

import { useEffect, useState } from 'react'
import type { Box } from './storyViews.ts'

const now = (): Box => ({ width: window.innerWidth, height: window.innerHeight })

export function useScreenSize(): Box {
  const [size, setSize] = useState(now)
  useEffect(() => {
    const update = () => setSize(now)
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return size
}
