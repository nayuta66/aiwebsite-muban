# TestimonialMarquee 迁移状态

本文档记录项目中所有 Testimonial 组件迁移到统一的 `TestimonialMarquee` 组件的进度。

## 迁移目标

将项目中所有独立的 Testimonial 实现统一替换为 `TestimonialMarquee` 组件，实现：

- 统一的滚动展示效果
- 一致的视觉风格
- 更好的代码复用性
- 更易于维护

## 迁移进度统计

- **已完成**: 29/29 (100%)
- **总进度**: 100%

---

## 已完成组件 ✅

| 序号 | 组件路径                                                         | 页面类型      | 完成日期   |
| ---- | ---------------------------------------------------------------- | ------------- | ---------- |
| 1    | `app/[locale]/components/UserTestimonials/index.tsx`             | 主页用户评价  | 2025-12-21 |
| 2    | `tools/text-to-image/components/TestimonialsSection.tsx`         | 文字转图片    | 2025-12-21 |
| 3    | `tools/photo-to-anime/components/TestimonialsSection.tsx`        | 照片转动漫    | 2025-12-21 |
| 4    | `tools/background-removal/components/Testimonials.tsx`           | 背景移除      | 2025-12-21 |
| 5    | `tools/ai-face-swap/components/TestimonialsSection.tsx`          | AI 换脸       | 2025-12-21 |
| 6    | `tools/photo-to-video/components/TestimonialSection.tsx`         | 照片转视频    | 2025-12-21 |
| 7    | `tools/ai-image-to-video/components/TestimonialsSection.tsx`     | AI 图片转视频 | 2025-12-21 |
| 8    | `tools/ai-hug/components/TestimonialSection.tsx`                 | AI 拥抱       | 2025-12-21 |
| 9    | `tools/ai-smile/components/TestimonialsSection.tsx`              | AI 微笑       | 2025-12-21 |
| 10   | `tools/ai-tattoo-generator/components/TestimonialSection.tsx`    | AI 纹身生成器 | 2025-12-21 |
| 11   | `tools/ai-clothes-changer/components/TestimonialsSection.tsx`    | AI 换衣       | 2025-12-21 |
| 12   | `tools/ai-background-replace/components/Testimonials.tsx`        | AI 背景替换   | 2025-12-21 |
| 13   | `tools/ai-image-background-remover/components/Testimonials.tsx`  | AI 背景移除器 | 2025-12-21 |
| 14   | `tools/ai-remove-watermark/components/Testimonials.tsx`          | AI 去水印     | 2025-12-21 |
| 15   | `tools/ai-portrait/components/TestimonialsSection.tsx`           | AI 人像       | 2025-12-21 |
| 16   | `tools/ai-headshot-generator/components/TestimonialSection.tsx`  | AI 头像生成   | 2025-12-21 |
| 17   | `tools/ai-art-generator-free/components/TestimonialsSection.tsx` | AI 艺术生成   | 2025-12-21 |
| 18   | `tools/ai-face-swap-video/components/TestimonialsSection.tsx`    | 视频换脸      | 2025-12-21 |
| 19   | `tools/ai-logo-maker/components/TestimonialSection.tsx`          | AI Logo 制作  | 2025-12-21 |
| 20   | `tools/ghibli/components/TestimonialSection.tsx`                 | 吉卜力风格    | 2025-12-21 |
| 21   | `tools/sketch/components/TestimonialSection.tsx`                 | 素描风格      | 2025-12-21 |
| 22   | `tools/old-filter/components/TestimonialSection.tsx`             | 老照片滤镜    | 2025-12-21 |
| 23   | `tools/image-extenter/components/TestimonialSection.tsx`         | 图片扩展      | 2025-12-21 |
| 24   | `tools/memory-video/components/TestimonialsSection.tsx`          | 记忆视频      | 2025-12-21 |
| 25   | `tools/colorize/components/TestimonialSection.tsx`               | 图片上色      | 2025-12-21 |
| 26   | `tools/photo-restore/components/TestimonialSection/index.tsx`    | 照片修复      | 2025-12-21 |
| 27   | `tools/color-enhance/components/TestimonialsSection.tsx`         | 颜色增强      | 2025-12-21 |
| 28   | `tools/upscale/components/TestimonialSection.tsx`                | 图片放大      | 2025-12-21 |
| 29   | `tools/text-to-video/components/TestimonialsSection.tsx`         | 文字转视频    | 2025-12-21 |

---

## 这里的组件目录不存在，已跳过

| 序号 | 组件路径                                                     | 页面名称    | 说明       |
| ---- | ------------------------------------------------------------ | ----------- | ---------- |
| 1    | `tools/ai-object-remover/components/TestimonialsSection.tsx` | AI 物体移除 | 目录未找到 |
| 2    | `tools/image-splitter`                                       | 图片分割    | 目录未找到 |
| 3    | `tools/ai-image-enhancer`                                    | 图片增强    | 目录未找到 |

---

## 迁移模板

### 基础模板（Server Component）

```tsx
import React from 'react';
import { getTranslations } from 'next-intl/server';
import { TestimonialMarquee } from '@shared/components/TestimonialMarquee';
import type { Testimonial } from '@shared/components/TestimonialMarquee/types';

const TestimonialSection = async ({ toolUrl }: { toolUrl: string }) => {
  const t = await getTranslations('your-namespace');

  const baseTestimonials: Testimonial[] = [
    {
      id: '1',
      content: t('testimonial1.content'),
      name: t('testimonial1.author'),
      role: 'User',
      avatar: 'https://randomuser.me/api/portraits/women/44.jpg',
      animationDelay: '0s',
    },
    // ... 更多评价
  ];

  // Duplicate testimonials to ensure smooth scrolling
  const testimonials = [...baseTestimonials, ...baseTestimonials.map((t) => ({ ...t, id: `${t.id}-dup` }))];

  return (
    <section
      className="py-20 relative"
      style={{ backgroundColor: '#YOUR_BG_COLOR' }}
    >
      <div className="container mx-auto px-4">
        <h2 className="text-4xl font-bold text-center text-white mb-8">{t('testimonialTitle')}</h2>
        <TestimonialMarquee
          testimonials={testimonials}
          gradientColor="#YOUR_BG_COLOR"
        />
      </div>
    </section>
  );
};

export default TestimonialSection;
```

### 客户端组件模板（Client Component）

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { TestimonialMarquee } from '@shared/components/TestimonialMarquee';
import type { Testimonial } from '@shared/components/TestimonialMarquee/types';

export default function TestimonialsSection({ toolUrl }: { toolUrl: string }) {
  const t = useTranslations('your-namespace');

  const baseTestimonials: Testimonial[] = [
    // ... 评价数据
  ];

  // Duplicate testimonials to ensure smooth scrolling
  const testimonials = [...baseTestimonials, ...baseTestimonials.map((t) => ({ ...t, id: `${t.id}-dup` }))];

  return (
    <section
      className="py-24 px-4 relative"
      style={{ backgroundColor: '#YOUR_BG_COLOR' }}
    >
      <div className="container mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-4xl font-bold mb-6">{t('testimonials.title')}</h2>
        </div>

        <TestimonialMarquee
          testimonials={testimonials}
          gradientColor="#YOUR_BG_COLOR"
        />
      </div>
    </section>
  );
}
```

---

## 迁移注意事项

### 1. 头像更换

- ❌ 不再使用: `https://api.dicebear.com/7.x/avataaars/svg?seed=xxx`
- ✅ 推荐使用: `https://randomuser.me/api/portraits/[women|men]/[数字].jpg`
- ⚠️ 注意: 确保 `img-src` CSP 允许 `randomuser.me` 域名。

### 2. 背景颜色配置

确保设置正确的 `gradientColor` 以匹配页面背景：

- 主页: `#EEF2FF`
- 深色工具页: `#0f0f23`, `#0a0a1f` 等
- 紫色主题: `#171124`

### 3. 数据结构调整

旧结构中的字段需要映射到新结构：

- `author` → `name`
- `quote` → `content`
- `location` → `role` (可选)
- `添加必需的 `id` 字段
- **重要**: 移除 `rating`, `stars` 等不支持的字段，以避免 TS 错误。

### 4. 国际化键名

确保翻译文件中包含所需的键。

### 5. 无限滚动数据量

如果数据量较少（少于 5 条），请复制数据以确保 `TestimonialMarquee` 无限滚动效果流畅：

```tsx
const testimonials = [...baseTestimonials, ...baseTestimonials.map((t) => ({ ...t, id: `${t.id}-dup` }))];
```

---

## 相关文件

- 组件源码: `apps/web/modules/shared/components/TestimonialMarquee/`
- 类型定义: `apps/web/modules/shared/components/TestimonialMarquee/types.ts`
- 卡片组件: `apps/web/modules/shared/components/TestimonialMarquee/TestimonialCard.tsx`
- Tailwind 动画配置: `apps/web/tailwind.config.ts` (marquee, fade-in 动画)

---

最后更新: 2025-12-21
