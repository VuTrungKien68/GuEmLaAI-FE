'use client'

import Link from 'next/link'
import { Compare } from '@/views/try-on/components/ui/Compare'

export default function LandingPage() {
  return (
    <div className='min-h-screen bg-white'>
      <main>
        <div className='relative flex flex-col min-h-[1000px] bg-white'>
          <div className='relative shrink-0 h-full w-full overflow-x-hidden overflow-y-auto'>
            <div className='relative flex flex-col items-center overflow-auto'>
              {/* Navbar */}
              <nav className='fixed top-0 left-0 right-0 z-50 flex items-center justify-center w-full py-4 md:z-40'>
                <div className='flex items-center justify-between w-full max-w-none px-4 py-0 bg-transparent rounded-none md:max-w-screen-lg md:px-6 md:py-3 md:backdrop-blur-[48px] md:bg-white/20 md:rounded-full'>
                  <Link aria-label='Alta Homepage' href='/' className='block'>
                    <img
                      src='https://c.animaapp.com/mix0f2mjLv0JBv/assets/icon-1.svg'
                      alt='Icon'
                      className='h-[28.8px] w-[68px]'
                    />
                  </Link>
                  <Link
                    href='/login'
                    className='flex items-center px-4 py-2 bg-black/10 rounded-full whitespace-nowrap'
                  >
                    <p className='text-white whitespace-nowrap'>Sign in</p>
                  </Link>
                </div>
              </nav>

              {/* Hero Section */}
              <section className='relative flex flex-col items-center w-full z-10 overflow-hidden pt-8 bg-neutral-950 md:bg-stone-950 md:pt-20'>
                <span className='flex flex-col items-center h-full w-full pt-8 pb-24 px-5 md:pb-0 md:px-0'>
                  <div className='flex flex-col items-center max-w-screen-lg w-full mx-auto'>
                    <h1 className='text-white text-[64px] font-medium leading-[58px] text-left w-full mb-6 md:text-[120px] md:leading-[120px] md:w-min md:mb-8'>
                      Dress with{' '}
                      <span className='text-[64px] leading-[58px] md:text-[120px] md:leading-[120px]'>confidence</span>
                    </h1>
                    <p className='text-white/60 text-base leading-6 max-w-none text-left mb-6 md:text-xl md:leading-7 md:max-w-[675px] md:text-center md:mb-10'>
                      Your personal AI stylist that truly gets you - from the clothes in your closet to the looks you
                      love.
                    </p>
                    <span className='flex flex-col items-center justify-center gap-y-4 w-full mb-10 md:mb-16'>
                      <button className='flex items-center gap-x-3 px-14 py-6 text-lg font-medium text-black bg-white rounded-full text-center whitespace-nowrap md:text-xl'>
                        Sign in
                      </button>
                      <button className='block px-8 py-6 text-white text-lg font-medium bg-transparent rounded-full border-2 border-white text-center md:text-xl'>
                        Sign up
                      </button>
                    </span>
                  </div>

                  <span className='relative block max-w-screen-2xl w-full mx-auto'>
                    {/* clothes sides (desktop) */}
                    <div className='absolute hidden h-[806px] justify-between w-full z-0 p-24 left-0 top-0 md:flex'>
                      <div className='grid shrink-0 grid-flow-col grid-rows-[repeat(2,minmax(0px,1fr))] h-full justify-items-center gap-x-12 gap-y-12'>
                        <img
                          src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838579/app-assets/landing/pedxfe1ptaxlhweogkw4.webp'
                          alt='DressShirt'
                          className='h-full max-w-full'
                        />
                        <img
                          src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838578/app-assets/landing/x2rsqssl0i3vc7k68gcd.webp'
                          alt='Skirt'
                          className='h-full max-w-full'
                        />
                        <img
                          src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838578/app-assets/landing/yej7ry8lwelwbnwuzz7p.webp'
                          alt='Leather'
                          className='h-full max-w-full'
                        />
                        <img
                          src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838579/app-assets/landing/scwnh4w6hmycge2v0bo6.webp'
                          alt='Top'
                          className='h-full max-w-full'
                        />
                      </div>

                      <div className='flex flex-col h-full gap-x-12 gap-y-12'>
                        <img
                          src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838579/app-assets/landing/pedxfe1ptaxlhweogkw4.webp'
                          alt='DressShirt'
                          className='h-3/6 max-w-full'
                        />
                        <img
                          src='https://res.cloudinary.com/flagshipcloud/image/upload/v1692564634/app-assets/landing/Bottom6_qhnbm8.webp'
                          alt='Skirt'
                          className='h-3/6 max-w-full'
                        />
                      </div>

                      <div className='grid shrink-0 grid-flow-col grid-rows-[repeat(2,minmax(0px,1fr))] h-full justify-items-center gap-x-12 gap-y-12'>
                        <img
                          src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838578/app-assets/landing/co9uynk9v3bsrvbkytxl.webp'
                          alt='ShoesAndGlasses'
                          className='h-full max-w-full'
                        />
                        <img
                          src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838578/app-assets/landing/kbvr4cvyihifymkgpgsc.webp'
                          alt='Blouson'
                          className='h-full max-w-full'
                        />
                        <img
                          src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838579/app-assets/landing/k5kzx6tz7lio6u0k3oja.webp'
                          alt='Blazer'
                          className='h-full max-w-full'
                        />
                        <img
                          src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838578/app-assets/landing/jt6rdcvn3qx2mgqey4x1.webp'
                          alt='Bag'
                          className='h-full max-w-full'
                        />
                      </div>
                    </div>

                    {/* phone video */}
                    <div className='backdrop-blur-lg bg-white/20 max-w-none w-full z-10 mx-0 p-3 rounded-[56px] md:max-w-[390px] md:mx-auto md:p-4'>
                      <div className='relative w-full aspect-[9/16] rounded-[42px] overflow-hidden'>
                        <Compare
                          firstImage='https://storage.googleapis.com/gemini-95-icons/asr-tryon.jpg'
                          secondImage='https://storage.googleapis.com/gemini-95-icons/asr-tryon-model.png'
                          slideMode='drag'
                          className='relative h-full w-full'
                        />
                      </div>
                    </div>
                  </span>
                </span>
              </section>

              {/* Featured Section */}
              <section className='bg-black w-full z-10 mt-0 md:-mt-4'>
                <div className='flex flex-col items-center justify-center gap-10 w-full px-6 py-16 bg-white rounded-t-[48px] md:px-8 md:py-24'>
                  <div className='max-w-4xl w-full space-y-6'>
                    {/* First paragraph */}
                    <div className='bg-gradient-to-br from-purple-50/50 to-indigo-50/30 rounded-lg p-8 md:p-12 shadow-[0_2px_8px_rgba(0,0,0,0.08)] border border-purple-100/50'>
                      <p className='text-2xl md:text-4xl lg:text-5xl font-normal leading-relaxed text-gray-800'>
                        Featured in Vogue, Alta knows your wardrobe inside out, styling you for date nights
                        <img
                          src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1729721274/app-assets/vbjnol9siroshguq9dkt'
                          alt='Dress'
                          className='inline-block h-8 w-8 md:h-12 md:w-12 mx-1.5 md:mx-2 align-middle object-contain drop-shadow-sm'
                        />
                        , job interviews
                        <img
                          src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1729721274/app-assets/v72fkixg1r42hmwc4149'
                          alt='Shirt'
                          className='inline-block h-8 w-8 md:h-12 md:w-12 mx-1.5 md:mx-2 align-middle object-contain drop-shadow-sm'
                        />
                        , and everything in
                        <img
                          src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1730141750/app-assets/wca0avmbshmvcnheisfj'
                          alt='Sandals'
                          className='inline-block h-8 w-8 md:h-12 md:w-12 mx-1.5 md:mx-2 align-middle object-contain drop-shadow-sm'
                        />
                        between.
                      </p>
                    </div>

                    {/* Second paragraph */}
                    <div className='bg-gradient-to-br from-purple-50/50 to-indigo-50/30 rounded-lg p-8 md:p-12 shadow-[0_2px_8px_rgba(0,0,0,0.08)] border border-purple-100/50'>
                      <p className='text-2xl md:text-4xl lg:text-5xl font-normal leading-relaxed text-gray-800'>
                        Never be stressed getting dressed again. With Alta you&apos;ll always look
                        <img
                          src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1730141640/app-assets/b14asigjvfzskp4uipde'
                          alt='Necklace'
                          className='inline-block h-8 w-8 md:h-12 md:w-12 mx-1.5 md:mx-2 align-middle object-contain drop-shadow-sm'
                        />
                        your best.
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Talk to Alta Section */}
              <section className='w-full mt-8'>
                <section className='bg-white w-full py-4 rounded-b-[48px] md:pt-0 md:pb-24'>
                  <section className='flex flex-col max-w-screen-lg gap-y-4 w-full mx-auto'>
                    <div className='flex flex-col bg-stone-50 rounded-3xl'>
                      <div className='w-auto mt-8 mx-auto md:w-[756px] md:mt-32'>
                        <p className='text-3xl text-neutral-600 font-semibold leading-9 md:text-[56px] md:leading-[62.72px]'>
                          Talk to Alta
                        </p>
                        <p className='text-neutral-600 text-3xl leading-9 md:text-[56px] md:leading-[62.72px]'>
                          Get the perfect look
                        </p>
                        <p className='text-neutral-600 text-xl leading-7 max-w-[420px] text-left mt-4 md:mt-6'>
                          Tell Alta your plans, Alta picks the ideal outfit. And you can adjust it until it&apos;s just
                          right.
                        </p>
                      </div>

                      <div className='relative w-full overflow-hidden mt-4 p-4 md:mt-[54px] md:pb-10'>
                        <div className='relative list-none w-full z-[1] overflow-hidden mx-auto'>
                          <div className='relative flex h-full translate-x-[-699.977px] w-full z-[1]'>
                            <div className='relative shrink-0 h-full w-full mr-10 md:w-[45%]'>
                              <img
                                src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1730143974/app-assets/hw5zinc5a1laqcrqwa9l'
                                alt='date'
                                className='shrink-0 max-w-full w-full rounded-3xl'
                              />
                            </div>
                            <div className='relative shrink-0 h-full w-full mr-10 md:w-[45%]'>
                              <img
                                src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1730143976/app-assets/ndwdr1bzl4vizebhmzok'
                                alt='trip'
                                className='shrink-0 max-w-full w-full rounded-3xl'
                              />
                            </div>
                            <div className='relative shrink-0 h-full w-full mr-10 md:w-[45%]'>
                              <img
                                src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1730143976/app-assets/euwyfcxahysg6wbnvvaf.webp'
                                alt='brunch'
                                className='shrink-0 max-w-full w-full rounded-3xl'
                              />
                            </div>
                            <div className='relative shrink-0 h-full w-full ml-0 mr-10 md:w-[45%] md:ml-10'>
                              <img
                                src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1730143976/app-assets/wbih2npeoztxfengdzwr'
                                alt='work'
                                className='shrink-0 max-w-full w-full rounded-3xl'
                              />
                            </div>
                          </div>
                        </div>

                        <div className='absolute text-white text-4xl backdrop-blur-xl bg-black/10 leading-10 translate-x-[-50%] z-10 px-8 py-6 rounded-full left-2/4 bottom-20'>
                          <div>
                            <span>Mimosas &amp; Waffl</span>
                            <span className='ml-px'>|</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <span className='grid grid-cols-2 gap-x-4 w-full'>
                      <div className='flex flex-col bg-stone-50 w-full p-12 rounded-3xl'>
                        <div className='backdrop-blur-lg bg-white/20 w-full mt-12 mb-0 md:mt-0 md:mb-12 p-3 rounded-[56px] md:p-4'>
                          <div className='relative w-full aspect-[9/16] rounded-[42px] overflow-hidden'>
                            <Compare
                              firstImage='https://storage.googleapis.com/gemini-95-icons/asr-tryon.jpg'
                              secondImage='https://storage.googleapis.com/gemini-95-icons/asr-tryon-model.png'
                              slideMode='drag'
                              className='relative h-full w-full'
                            />
                          </div>
                        </div>
                        <p className='text-3xl leading-9 text-neutral-800'>Rediscover your wardrobe</p>
                        <p className='text-neutral-600 text-3xl leading-9'>See all your clothes in one place.</p>
                      </div>

                      <div className='flex flex-col bg-stone-50 w-full p-12 rounded-3xl'>
                        <div className='backdrop-blur-lg bg-white/20 w-full mt-12 mb-0 md:mt-0 md:mb-12 p-3 rounded-[56px] md:p-4'>
                          <div className='relative w-full aspect-[9/16] rounded-[42px] overflow-hidden'>
                            <Compare
                              firstImage='https://storage.googleapis.com/gemini-95-icons/asr-tryon.jpg'
                              secondImage='https://storage.googleapis.com/gemini-95-icons/asr-tryon-model.png'
                              slideMode='drag'
                              className='relative h-full w-full'
                            />
                          </div>
                        </div>
                        <p className='text-3xl leading-9 text-neutral-800'>Try it on your avatar</p>
                        <p className='text-neutral-600 text-3xl leading-9'>
                          See how to style potential new pieces with your closet.
                        </p>
                      </div>
                    </span>
                  </section>
                </section>
              </section>

              {/* Trending Section */}
              <section className='bg-black w-full mt-8'>
                <section className='bg-white w-full pt-12 pb-24 rounded-b-[48px] md:pt-0'>
                  <div className='max-w-screen-lg w-full mx-auto px-5 md:px-0'>
                    <div className='flex flex-col max-w-none w-full ml-0 md:max-w-[650px] md:ml-[10%]'>
                      <p className='text-[40px] font-medium leading-[49.6px] md:text-[56px] md:leading-[63px] text-neutral-800'>
                        Setting the trend
                      </p>
                      <p className='text-neutral-600 text-[40px] tracking-[-1px] leading-[49.6px] md:text-[56px] md:tracking-[-1.4px] md:leading-[63px]'>
                        Join the world&apos;s most stylish people using Alta
                      </p>
                    </div>
                  </div>
                </section>
              </section>

              {/* Style Goal Section */}
              <section className='w-full'>
                <div className='relative flex justify-center pt-20 pb-6 bg-neutral-950 md:bg-stone-950 md:pt-36'>
                  <div className='flex flex-col max-w-screen-lg w-full px-5 md:items-center md:px-0'>
                    <p className='text-white text-[64px] font-medium leading-[59px] text-left w-full md:text-[88px] md:leading-[81px] md:text-center md:w-fit'>
                      What&apos;s your
                    </p>
                    <p className='text-white text-[64px] leading-[59px] text-left w-full md:text-[88px] md:leading-[81px] md:text-center md:w-fit'>
                      style goal?
                    </p>

                    <div className='flex flex-col gap-y-3 mt-12 md:items-center md:mt-20'>
                      {[
                        'Plan my outfits better',
                        'Look professional at work',
                        'Expand my wardrobe',
                        'Evolve my style',
                        'Wear my clothes more'
                      ].map(text => (
                        <Link
                          key={text}
                          href='/login'
                          className='block text-white text-2xl bg-zinc-900 leading-8 text-center w-fit px-10 py-6 rounded-full md:text-3xl md:leading-9'
                        >
                          {text}
                        </Link>
                      ))}
                    </div>

                    <div className='z-10 mt-[120px] mx-auto md:mx-0'>
                      <img
                        src='https://c.animaapp.com/mix0f2mjLv0JBv/assets/icon-3.svg'
                        alt='Icon'
                        className='h-[69px] w-[238px]'
                      />
                    </div>

                    <div className='flex flex-col w-full z-10 mt-20 md:items-center md:flex-row-reverse md:justify-between'>
                      <span className='flex gap-x-6'>
                        <a href='https://www.instagram.com/alta/' aria-label='Instagram' className='block'>
                          <img
                            src='https://c.animaapp.com/mix0f2mjLv0JBv/assets/icon-4.svg'
                            alt='Instagram'
                            className='h-[25px] w-6'
                          />
                        </a>
                        <a href='https://www.tiktok.com/@altadaily' aria-label='TikTok' className='block'>
                          <img
                            src='https://c.animaapp.com/mix0f2mjLv0JBv/assets/icon-5.svg'
                            alt='TikTok'
                            className='h-[21px] w-[18px]'
                          />
                        </a>
                      </span>

                      <span className='flex gap-x-8 mt-8 md:mt-0'>
                        <img
                          src='https://c.animaapp.com/mix0f2mjLv0JBv/assets/icon-1.svg'
                          alt='Logo'
                          className='h-[28.8px] w-[68px]'
                        />
                        <a href='https://www.altadaily.com/privacy' className='block'>
                          <span className='text-zinc-500 text-lg leading-7'>Privacy Policy</span>
                        </a>
                        <a href='https://www.altadaily.com/terms-conditions' className='block'>
                          <span className='text-zinc-500 text-lg leading-7'>Terms</span>
                        </a>
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
