import type { ComponentPropsWithoutRef } from 'react';
import mark from '../assets/brand/logo-mark.svg?raw';
import wordmark from '../assets/brand/logo-wordmark.svg?raw';
import contourMap from '../assets/illustrations/contour-map.svg?raw';
import emptySearch from '../assets/illustrations/empty-search.svg?raw';
import emptySubmissions from '../assets/illustrations/empty-submissions.svg?raw';
import examClock from '../assets/illustrations/exam-clock.svg?raw';
import loginHero from '../assets/illustrations/login-hero.svg?raw';
import matrixBrackets from '../assets/illustrations/matrix-brackets.svg?raw';
import sineWaveform from '../assets/illustrations/sine-waveform.svg?raw';
import surfaceWireframe from '../assets/illustrations/surface-wireframe.svg?raw';

const illustrations = {
  'contour-map': contourMap,
  'empty-search': emptySearch,
  'empty-submissions': emptySubmissions,
  'exam-clock': examClock,
  'login-hero': loginHero,
  'matrix-brackets': matrixBrackets,
  'sine-waveform': sineWaveform,
  'surface-wireframe': surfaceWireframe,
};

export type IllustrationName = keyof typeof illustrations;

type ArtProps = Omit<ComponentPropsWithoutRef<'span'>, 'children' | 'dangerouslySetInnerHTML'>;

function InlineArt({ markup, 'aria-label': label, ...props }: ArtProps & { markup: string }) {
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={!label || undefined}
      {...props}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

export function Illustration({ name, className, ...props }: ArtProps & { name: IllustrationName }) {
  return (
    <InlineArt
      {...props}
      className={`ui-illustration ${className ?? ''}`}
      markup={illustrations[name]}
    />
  );
}

export function BrandMark({
  variant = 'mark',
  className,
  ...props
}: ArtProps & { variant?: 'mark' | 'wordmark' }) {
  return (
    <InlineArt
      {...props}
      className={`ui-brand-mark ${className ?? ''}`}
      data-variant={variant}
      markup={variant === 'mark' ? mark : wordmark}
    />
  );
}
