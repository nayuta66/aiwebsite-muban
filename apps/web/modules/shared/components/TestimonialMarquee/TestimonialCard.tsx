import Image from 'next/image';
import type { Testimonial, ThemeType } from './types';

interface TestimonialCardProps {
  testimonial: Testimonial;
  theme?: ThemeType;
}

const themeStyles = {
  light: {
    cardBg: '#FFFFFF',
    cardBorder: '#E6E2DA',
    nameColor: '#2D3A31',
    roleColor: '#5A6B62',
    contentColor: '#2D3A31',
  },
  dark: {
    cardBg: '#1d1429',
    cardBorder: '#2a2335',
    nameColor: '#FFFFFF',
    roleColor: '#9CA3AF',
    contentColor: '#D1D5DB',
  },
};

export function TestimonialCard({ testimonial, theme = 'dark' }: TestimonialCardProps) {
  const { name, role, company, avatar, content, animationDelay = '0s' } = testimonial;
  const styles = themeStyles[theme];

  const roleText = company ? `${role} at ${company}` : role;

  return (
    <figure
      className="animate-fade-in rounded-3xl p-8 opacity-0 shadow-sm transition-all duration-300 hover:scale-[1.02]"
      style={{
        animationDelay,
        backgroundColor: styles.cardBg,
        borderWidth: '1px',
        borderColor: styles.cardBorder,
      }}
    >
      <div className="flex flex-col items-start">
        <div className="flex gap-2">
          <Image
            alt={name}
            loading="lazy"
            width={40}
            height={40}
            className="h-10 w-10 rounded-full"
            src={avatar}
          />
          <div>
            <h3 className="text-sm font-medium" style={{ color: styles.nameColor }}>
              {name}
            </h3>
            <p className="text-sm font-normal" style={{ color: styles.roleColor }}>
              {roleText}
            </p>
          </div>
        </div>
        <p className="text-base mt-4 leading-relaxed" style={{ color: styles.contentColor }}>
          {content}
        </p>
      </div>
    </figure>
  );
}
