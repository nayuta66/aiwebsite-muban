'use client';

import { cn } from '@ui/lib';
import type { TestimonialMarqueeProps, Testimonial, ThemeType } from './types';
import { TestimonialCard } from './TestimonialCard';

interface TestimonialColumnProps {
  testimonials: Testimonial[];
  duration: string;
  className?: string;
  theme?: ThemeType;
}

function TestimonialColumn({ testimonials, duration, className, theme = 'dark' }: TestimonialColumnProps) {
  // 重复数据以创建无限滚动效果
  const duplicatedTestimonials = [...testimonials, ...testimonials];
  const themeClass = theme === 'light' ? '' : 'dark';

  return (
    <div
      className={cn(`animate-marquee space-y-8 py-4 ${themeClass}`, className)}
      style={{ '--marquee-duration': duration } as React.CSSProperties}
    >
      {duplicatedTestimonials.map((testimonial, index) => (
        <TestimonialCard
          key={`${testimonial.id}-${index}`}
          testimonial={testimonial}
          theme={theme}
        />
      ))}
    </div>
  );
}

/**
 * TestimonialMarquee - A reusable auto-scrolling testimonial component
 *
 * Features:
 * - Responsive design (1 column mobile, 2 tablet, 3 desktop)
 * - Auto-scrolling marquee animation
 * - Gradient fade effects at top and bottom
 * - Light and dark theme support
 * - Fully customizable via props
 *
 * @example
 * ```tsx
 * const testimonials = [
 *   {
 *     id: '1',
 *     name: 'John Doe',
 *     role: 'CEO',
 *     company: 'Acme Inc',
 *     avatar: '/images/john.jpg',
 *     content: 'This product is amazing!',
 *     animationDelay: '0.2s'
 *   }
 * ];
 *
 * <TestimonialMarquee testimonials={testimonials} theme="light" />
 * ```
 */
export function TestimonialMarquee({
  testimonials,
  className,
  gradientColor = '',
  theme = 'dark'
}: TestimonialMarqueeProps) {
  // Split testimonials into 3 columns for different screen sizes
  const splitIntoColumns = (items: Testimonial[], numColumns: number): Testimonial[][] => {
    const columns: Testimonial[][] = Array.from({ length: numColumns }, () => []);
    items.forEach((item, index) => {
      columns[index % numColumns].push(item);
    });
    return columns;
  };

  const columns = splitIntoColumns(testimonials, 3);

  // Calculate animation durations based on content length
  const calculateDuration = (items: Testimonial[]) => {
    const totalLength = items.reduce((acc, item) => acc + item.content.length, 0);
    return `${Math.max(30000, totalLength * 150)}ms`;
  };

  const themeClass = theme === 'light' ? '' : 'dark';

  return (
    <div
      className={cn(
        `relative -mx-4 mt-8 sm:mt-12 grid h-[49rem] max-h-[150vh] grid-cols-1 items-start gap-8 overflow-hidden px-4 md:grid-cols-2 lg:grid-cols-3 ${themeClass}`,
        className
      )}
    >
      {/* Column 1 - Visible on all screen sizes */}
      <TestimonialColumn
        testimonials={columns[0]}
        duration={calculateDuration(columns[0])}
        theme={theme}
      />

      {/* Column 2 - Hidden on mobile, visible from md up - Slower speed */}
      <TestimonialColumn
        testimonials={columns[1]}
        duration={`${Number.parseInt(calculateDuration(columns[1])) * 1.2}ms`}
        className="hidden md:block"
        theme={theme}
      />

      {/* Column 3 - Hidden on mobile and tablet, visible from lg up */}
      <TestimonialColumn
        testimonials={columns[2]}
        duration={calculateDuration(columns[2])}
        className="hidden lg:block"
        theme={theme}
      />

      {/* Gradient overlays for fade effect */}
      {gradientColor && (
        <>
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b"
            style={{
              backgroundImage: `linear-gradient(to bottom, ${gradientColor}, transparent)`,
            }}
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t"
            style={{
              backgroundImage: `linear-gradient(to top, ${gradientColor}, transparent)`,
            }}
          />
        </>
      )}
    </div>
  );
}
