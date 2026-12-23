import React, { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

interface NaturalScrollSectionProps {
  id: string
  className?: string
  ariaLabelledBy?: string
  /** Disables scroll-driven assembly gracefully (e.g. prefers-reduced-motion) */
  disabled?: boolean
  /** Lightweight callback firing directly into mutable refs — zero React re-renders! */
  onProgress?: (progress: number, isActive: boolean) => void
  children: React.ReactNode
}

/**
 * Natural, unpinned ScrollTrigger section.
 * - ZERO pinning, ZERO sticky locking, ZERO wheel interception, ZERO dead-scroll zones.
 * - Compact scroll range: start 'top 95%' → end 'top 15%' (0.8vh total travel).
 * - Direct scrub: true (1:1 deterministic mapping, stops the instant scrolling stops).
 * - Fully reversible forward (0 → 1) and backward (1 → 0).
 */
export function PinnedSection({
  id,
  className = '',
  ariaLabelledBy,
  disabled = false,
  onProgress,
  children
}: NaturalScrollSectionProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const onProgressRef = useRef(onProgress)
  onProgressRef.current = onProgress

  useEffect(() => {
    const el = sectionRef.current
    if (!el || disabled) {
      onProgressRef.current?.(1, false)
      return
    }

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        id: `assembly-${id}`,
        trigger: el,
        start: 'top 95%',
        end: 'top 15%',
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress >= 0.999 ? 1 : self.progress <= 0.001 ? 0 : self.progress
          onProgressRef.current?.(p, self.isActive)
        },
        onLeave: () => {
          onProgressRef.current?.(1, false)
        },
        onLeaveBack: () => {
          onProgressRef.current?.(0, false)
        }
      })
    }, el)

    return () => {
      ctx.revert()
    }
  }, [id, disabled])

  return (
    <section
      ref={sectionRef}
      id={id}
      className={`natural-assembly-section ${className}`}
      aria-labelledby={ariaLabelledBy}
    >
      {children}
    </section>
  )
}
