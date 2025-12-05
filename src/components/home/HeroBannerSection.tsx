'use client'

import React from 'react'

const HeroBannerSection: React.FC = () => {
  return (
    <section className='relative overflow-hidden border-b border-primary'>

      {/* Animated background elements */}
      <div
        className='absolute top-0 left-1/4 w-96 h-96 rounded-full blur-3xl'
        style={{ backgroundColor: 'var(--mui-palette-primary-lighterOpacity)' }}
      ></div>
      <div
        className='absolute bottom-0 right-1/4 w-96 h-96 rounded-full blur-3xl'
        style={{ backgroundColor: 'var(--mui-palette-error-lighterOpacity)' }}
      ></div>

      <div className='relative w-full px-4 sm:px-6 lg:px-8 py-12 sm:py-20 lg:py-28'>
        <div className='grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center'>
          {/* Text Content */}
          <div className='space-y-6 sm:space-y-8'>
            <div className='space-y-2'>
              <h1 className='text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight'>
                <span
                  className='bg-clip-text text-transparent'
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, var(--mui-palette-primary-main), var(--mui-palette-error-main), var(--mui-palette-warning-main))'
                  }}
                >
                  AI-Powered
                </span>
                <br />
                Fashion Studio
              </h1>
              <p className='text-lg sm:text-xl text-gray-600 dark:text-gray-400'>
                Transform your wardrobe with cutting-edge AI technology
              </p>
            </div>

            <p className='text-gray-600 dark:text-gray-400 text-base sm:text-lg leading-relaxed max-w-lg'>
              Try clothes virtually, generate outfit ideas, and manage your digital wardrobe all in
              one place. Experience the future of fashion with our AI-powered platform.
            </p>
          </div>

          {/* Hero Image Placeholder */}
          <div className='relative h-64 sm:h-96 lg:h-full min-h-80'>
            <div
              className='absolute inset-0 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden'
              style={{
                background:
                  'linear-gradient(to bottom right, var(--mui-palette-primary-lightOpacity), var(--mui-palette-error-lightOpacity))'
              }}
            >
              <div className='absolute inset-0 flex items-center justify-center'>
                <div className='text-center space-y-4'>
                  <div
                    className='w-20 h-20 sm:w-24 sm:h-24 mx-auto rounded-full flex items-center justify-center'
                    style={{
                      background:
                        'linear-gradient(to bottom right, var(--mui-palette-primary-main), var(--mui-palette-error-main))'
                    }}
                  >
                    {/* Icon placeholder - có thể thay bằng icon từ iconify */}
                    <svg
                      className='w-10 h-10 sm:w-14 sm:h-14 text-white'
                      fill='none'
                      stroke='currentColor'
                      viewBox='0 0 24 24'
                    >
                      <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        strokeWidth={2}
                        d='M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z'
                      />
                    </svg>
                  </div>
                  <p className='text-gray-600 dark:text-gray-400 text-sm sm:text-base'>
                    Hero Image Showcase
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default HeroBannerSection

