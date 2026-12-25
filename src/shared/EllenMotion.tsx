import { useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(useGSAP)

// Entrance and click animations for the whole site. Rendered next to <Routes>,
// inside Suspense, so it runs once the lazy page really is on screen.
export default function EllenMotion() {
  const marker = useRef<HTMLSpanElement>(null)

  useGSAP((_, contextSafe) => {
    const page = marker.current?.parentElement
    if (!page) return

    // from() that cannot fight the CSS transitions, and leaves no inline styles behind
    const enter = (timeline: gsap.core.Timeline, selector: string, from: gsap.TweenVars, at: number) => {
      const items = page.querySelectorAll(selector)
      if (!items.length) return
      gsap.set(items, { transition: 'none' })
      timeline.from(items, {
        autoAlpha: 0,
        ...from,
        clearProps: 'transform,translate,rotate,scale,opacity,visibility,transition',
      }, at)
    }

    const intro = gsap.timeline({ defaults: { duration: 1.2, ease: 'back.out(1.6)' } })
    intro.from(page, { autoAlpha: 0, duration: 0.6, ease: 'power2.out', clearProps: 'opacity,visibility' }, 0)
    enter(intro, 'h1', { y: -60, scale: 0.85 }, 0.1)
    enter(intro, '.page-intro', { x: -80, stagger: 0.18 }, 0.35)
    enter(intro, '.shard-cell', { y: 90, rotation: -6, scale: 0.85, stagger: 0.22 }, 0.6)
    enter(intro, '.main-feature-links > *, .project-link, .dice-toggle', { y: 40, stagger: 0.12 }, 1.1)
    enter(intro, '.about-page, .comments', { x: -50, stagger: 0.1 }, 1.4)

    const onToggle = contextSafe!((event: Event) => {
      const target = event.target as HTMLDetailsElement
      if (!target.matches?.('.about-page') || !target.open) return
      gsap.from(target.querySelectorAll(':scope > :not(summary)'), {
        autoAlpha: 0, y: -30, duration: 1.1, stagger: 0.15, ease: 'back.out(1.7)',
        clearProps: 'transform,opacity,visibility',
      })
    })

    page.addEventListener('toggle', onToggle, true)
    return () => page.removeEventListener('toggle', onToggle, true)
  })

  return <span ref={marker} hidden />
}
