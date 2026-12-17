import { Fragment, memo } from 'react'
import type { RubySegment } from '../types'

interface RubyTextProps {
  segments: RubySegment[]
  showFurigana: boolean
  className?: string
}

export const RubyText = memo(function RubyText({
  segments,
  showFurigana,
  className,
}: RubyTextProps) {
  return (
    <span className={`jp-font ${showFurigana ? '' : 'hide-furigana'} ${className ?? ''}`}>
      {segments.map((seg, idx) =>
        seg.rt ? (
          <ruby key={idx}>
            {seg.text}
            <rt>{seg.rt}</rt>
          </ruby>
        ) : (
          <Fragment key={idx}>{seg.text}</Fragment>
        ),
      )}
    </span>
  )
})
