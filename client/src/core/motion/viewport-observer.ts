// client/src/core/motion/viewport-observer.ts — [Flyweight Pattern]
// Pools a single IntersectionObserver per rootMargin so dozens of media/card elements
// track visibility with O(1) observer overhead instead of allocating N observers.

type VisibilityCallback = (isIntersecting: boolean) => void

interface ObserverBucket {
  observer: IntersectionObserver
  callbacks: Map<Element, VisibilityCallback>
}

const buckets = new Map<string, ObserverBucket>()

function getBucket(rootMargin: string): ObserverBucket | null {
  if (typeof IntersectionObserver === 'undefined') return null
  let bucket = buckets.get(rootMargin)
  if (bucket) return bucket

  const callbacks = new Map<Element, VisibilityCallback>()
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const cb = callbacks.get(entry.target)
        if (cb) cb(entry.isIntersecting)
      }
    },
    { rootMargin, threshold: 0 },
  )

  bucket = { observer, callbacks }
  buckets.set(rootMargin, bucket)
  return bucket
}

export function observeViewportVisibility(
  element: Element,
  callback: VisibilityCallback,
  rootMargin = '120px 0px',
): () => void {
  const bucket = getBucket(rootMargin)
  if (!bucket) {
    callback(true)
    return () => undefined
  }

  bucket.callbacks.set(element, callback)
  bucket.observer.observe(element)

  return () => {
    bucket.observer.unobserve(element)
    bucket.callbacks.delete(element)
  }
}
