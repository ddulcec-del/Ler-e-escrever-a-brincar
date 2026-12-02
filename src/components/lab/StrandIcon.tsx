import React from 'react';
import { LAB_STRANDS, type LabStrandInfo } from '../../data/lab';
import { Doodle } from '../Sketch';

/**
 * The drawing of a Laboratório area on its highlighter colour: the same
 * pencil line drawings as the menu, instead of emojis, so every icon
 * shares the site's style.
 */
export const StrandIcon: React.FC<{
  strand: LabStrandInfo;
  /** Tailwind size of the square, e.g. "w-12 h-12". */
  size?: string;
  className?: string;
}> = ({ strand, size = 'w-12 h-12', className = '' }) => (
  <span
    aria-hidden="true"
    className={`mk-${LAB_STRANDS.indexOf(strand)} ${size} shrink-0 inline-flex items-center justify-center bg-(--mk) border-2 border-ink rounded-[3px] text-ink ${className}`}
  >
    <Doodle name={strand.doodle} className="w-[72%] h-[72%]" strokeWidth={2.6} />
  </span>
);
