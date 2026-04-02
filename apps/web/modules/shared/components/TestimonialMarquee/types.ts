export interface Testimonial {
  id: string;
  name: string;
  role: string;
  company?: string;
  avatar: string;
  content: string;
  animationDelay?: string;
}

export type ThemeType = 'light' | 'dark';

export interface ThemeConfig {
  cardBg: string;
  cardBorder: string;
  nameColor: string;
  roleColor: string;
  contentColor: string;
}

export interface TestimonialMarqueeProps {
  testimonials: Testimonial[];
  className?: string;
  gradientColor?: string;
  theme?: ThemeType;
}

export interface TestimonialColumnProps {
  testimonials: Testimonial[];
  duration: string;
  className?: string;
  theme?: ThemeType;
}

export interface TestimonialCardProps {
  testimonial: Testimonial;
  theme?: ThemeType;
}
