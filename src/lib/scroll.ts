import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/**
 * Fait monter la conversation en bas quand de nouveaux messages arrivent
 * ou quand un message s'écrit (streaming), sauf si l'utilisateur a
 * remonté la liste pour relire les anciens messages.
 */
export function useAutoScroll(deps: ReadonlyArray<unknown>, extra = '') {
  const ref = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  const prevExtra = useRef(extra)

  // Une fois le contenu chargé, on colle en bas.
  useEffect(() => {
    const el = ref.current
    if (el) el.scrollTop = el.scrollHeight
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onScroll = () => {
      const gap = el.scrollHeight - el.scrollTop - el.clientHeight
      stick.current = gap <= 80
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  // Quand un nouveau message arrive, on suit le bas si on était en bas.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!stick.current) return
    const el = ref.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' as ScrollBehavior })
  }, deps)

  // Pendant l'écriture d'un message, on suit en douceur.
  useEffect(() => {
    if (extra === prevExtra.current) return
    prevExtra.current = extra
    if (!stick.current) return
    const el = ref.current
    if (el) el.scrollTop = el.scrollHeight
  }, [extra])

  return ref as RefObject<HTMLDivElement>
}
