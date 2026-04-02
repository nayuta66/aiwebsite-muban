'use client'

import React, { useState, useEffect } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Link } from '@i18n/routing'

// Import Swiper styles
import 'swiper/css'
import 'swiper/css/free-mode'
import 'swiper/css/pagination'
import 'swiper/css/autoplay'

import './styles.css'

// Import required modules
import { FreeMode, Pagination, Autoplay } from 'swiper/modules'

interface GalleryItem {
  image: string
  text: string
  url?: string
}

interface GalleryCarouselProps {
  items?: GalleryItem[]
  spaceBetween?: number
  autoplay?: boolean
  autoplayDelay?: number
}

export default function GalleryCarousel({
  items,
  spaceBetween = 15,
  autoplay = false,
  autoplayDelay = 3000,
}: GalleryCarouselProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number>(-1)
  const [swiperReady, setSwiperReady] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    // Check if device is mobile on mount
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }

    checkMobile()

    // Listen for window resize
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768)
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const defaultItems: GalleryItem[] = [
    {
      image:
        'https://oss.x2one.us/tuchuang/img/2025/11/02/1762088758439_ytn4bi.gif',
      text: 'AI Hug Video',
      url: '/tools/ai-hug',
    },
    {
      image: 'https://oss.x2one.us/asstes/images/home/try-on.png',
      text: 'Virtual Try-On',
      url: '/tools/ai-clothes-changer',
    },
    {
      image: 'https://oss.x2one.us/asstes/images/home/woman-man.png',
      text: 'Ghibli Style',
      url: '/tools/ghibli',
    },
    {
      image: 'https://oss.x2one.us/asstes/gif/iShot_2025-07-04_21.58.26.gif',
      text: 'Old Photo Restoration',
      url: '/tools/photo-restore',
    },
    {
      image: 'https://oss.x2one.us/asstes/images/home/strawberry.png',
      text: 'AI Text to Image',
      url: '/tools/ai-art-generator-free',
    },
    {
      image: 'https://oss.x2one.us/aimakesong-gpt4o-image/videosource/w6.jpg',
      text: 'Fun Face Swap',
      url: '/tools/ai-face-swap',
    },
    {
      image: `https://oss.x2one.us/text2image/2025/08/09/1754733475226_4y5ve0.png`,
      text: 'text2image',
      url: '/tools/ai-art-generator-free',
    },
    {
      image: `https://oss.x2one.us/image2image/2025/10/18/1760773475178_bdkcyg.png`,
      text: 'Blurry Lights',
      url: '/tools/text-to-image',
    },
  ]

  const galleryItems = items && items.length ? items : defaultItems

  return (
    <div className="gallery-carousel-container">
      <Swiper
        slidesPerView="auto"
        spaceBetween={spaceBetween}
        freeMode={true}
        pagination={{
          clickable: true,
        }}
        autoplay={
          autoplay
            ? {
                delay: autoplayDelay,
                disableOnInteraction: false,
              }
            : false
        }
        modules={[FreeMode, Pagination, Autoplay]}
        className="gallery-swiper"
        onSwiper={() => setSwiperReady(true)}
      >
        {galleryItems.map((item, index) => (
          <SwiperSlide key={index}>
            <div
              className="gallery-slide"
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(-1)}
            >
              <div className="gallery-slide-image-container">
                {swiperReady && (
                  <img
                    src={item.image}
                    alt={item.text}
                    className="gallery-slide-image"
                    loading="lazy"
                  />
                )}

                {/* Overlay with button - only show overlay on hover, show button on mobile always */}
                {hoveredIndex === index && item.url && (
                  <div className="gallery-slide-overlay">
                    <Link href={item.url} className="gallery-slide-btn">
                      Free Trial Now
                    </Link>
                  </div>
                )}

                {/* Mobile button without overlay */}
                {isMobile && item.url && (
                  <div className="gallery-slide-mobile-button">
                    <Link href={item.url} className="gallery-slide-btn">
                      Free Trial Now
                    </Link>
                  </div>
                )}
              </div>

              {/* Text label */}
              <div className="gallery-slide-text">{item.text}</div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  )
}
