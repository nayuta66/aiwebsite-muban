// 站内用户评分（生产数据）
// 注意：结构化数据必须与页面可见内容一致，避免引发富结果不展示或合规风险。

export const SITE_SOFTWARE_APPLICATION_RATINGS = {
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: 4.8,
    reviewCount: 1628,
    bestRating: 5,
    worstRating: 1,
  },
  // 仅保留 Schema.org 需要的字段
  reviews: [
    {
      authorName: 'M*** (Indie musician)',
      ratingValue: 5,
      datePublished: '2025-12-08',
      reviewTitle: 'From idea to demo insanely fast',
      reviewBody:
        'I typed a hook + mood/style and got a structured demo in minutes. Perfect for rapid songwriting iteration.',
    },
    {
      authorName: 'S*** (Video editor)',
      ratingValue: 5,
      datePublished: '2025-12-06',
      reviewTitle: 'No more searching for royalty-free tracks',
      reviewBody:
        'I can generate music that matches the cut and pacing. Would love more beat-sync templates.',
    },
    {
      authorName: 'A*** (Content creator)',
      ratingValue: 4,
      datePublished: '2025-12-05',
      reviewTitle: 'Great, but prompts need guidance',
      reviewBody:
        'When the prompt is right it’s very consistent; when it’s not, it can drift. A prompt score + suggestions would help.',
    },
    {
      authorName: 'J*** (Podcast host)',
      ratingValue: 5,
      datePublished: '2025-12-03',
      reviewTitle: 'Finally consistent intro/outro branding',
      reviewBody:
        'I generated multiple variations with the same keywords and kept a coherent sound. Would love saved brand presets.',
    },
    {
      authorName: 'L*** (Game developer)',
      ratingValue: 4,
      datePublished: '2025-12-02',
      reviewTitle: 'Amazing for prototypes',
      reviewBody:
        'It accelerates early-stage game mood testing. Some instruments still sound synthetic sometimes, but overall usable.',
    },
    {
      authorName: 'K*** (Student)',
      ratingValue: 5,
      datePublished: '2025-11-30',
      reviewTitle: 'Beginner-friendly',
      reviewBody:
        'I don’t know production—filling in theme and vibe is enough to get something that sounds legit.',
    },
    {
      authorName: 'P*** (Producer)',
      ratingValue: 4,
      datePublished: '2025-11-28',
      reviewTitle: 'Excellent draft generator',
      reviewBody:
        'I treat outputs as starting points, then refine. More granular control for sections/harmony would be great.',
    },
    {
      authorName: 'C*** (Solo builder)',
      ratingValue: 3,
      datePublished: '2025-11-19',
      reviewTitle: 'Powerful but occasionally unstable',
      reviewBody:
        'Some generations are incredible, some miss the mark. Better model selection guidance would improve reliability.',
    },
  ],
} as const
