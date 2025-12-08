'use client'

import Link from 'next/link'

export default function LandingPage() {
  return (
    <div className='text-black text-sm not-italic normal-nums font-normal accent-auto box-border caret-transparent block tracking-[normal] leading-5 list-outside list-disc pointer-events-auto text-start indent-0 normal-case visible border-separate md:text-base md:leading-6'>
      <div className='text-sm box-border caret-transparent leading-5 md:text-base md:leading-6'>
        <main className='text-sm box-border caret-transparent leading-5 md:text-base md:leading-6'>
          <div className='relative text-sm bg-white box-border caret-transparent flex flex-col leading-5 min-h-[1000px] mx-auto md:text-base md:leading-6'>
            <div className='relative text-sm bg-white box-border caret-transparent shrink-0 h-full leading-5 overflow-x-hidden overflow-y-auto w-full mx-auto md:text-base md:leading-6'>
              <div className='relative text-sm items-center box-border caret-transparent flex flex-col leading-5 overflow-auto md:text-base md:leading-6'>
                {/* Navbar */}
                <nav className='fixed text-sm items-center box-border caret-transparent flex shrink-0 justify-center leading-5 overflow-x-hidden overflow-y-auto w-full z-50 py-4 top-0 md:text-base md:leading-6 md:z-40'>
                  <div className='text-sm items-center bg-transparent box-border caret-transparent flex justify-between leading-5 max-w-none w-full px-4 py-0 rounded-none md:text-base md:backdrop-blur-[48px] md:bg-white/20 md:leading-6 md:max-w-screen-lg md:pl-6 md:pr-3 md:py-3 md:rounded-full'>
                    <Link
                      aria-label='Alta Homepage'
                      href='/'
                      className='text-sm box-border caret-transparent block leading-5 md:text-base md:leading-6'
                    >
                      <img
                        src='https://c.animaapp.com/mix0f2mjLv0JBv/assets/icon-1.svg'
                        alt='Icon'
                        className='text-sm box-border caret-transparent h-[28.8px] leading-5 w-[68px] md:text-base md:leading-6'
                      />
                    </Link>
                    <Link
                      href='/login'
                      className='text-sm items-center bg-black/10 box-border caret-transparent flex leading-5 text-nowrap px-4 py-2 rounded-full md:text-base md:leading-6'
                    >
                      <p className='text-white text-sm box-border caret-transparent leading-5 text-nowrap md:text-base md:leading-6'>
                        Sign in
                      </p>
                    </Link>
                  </div>
                </nav>

                {/* Hero Section */}
                <section className='relative text-sm items-center bg-neutral-950 box-border caret-transparent flex flex-col leading-5 w-full z-10 overflow-hidden pt-8 md:text-base md:bg-stone-950 md:leading-6 md:pt-20'>
                  <span className='text-sm items-center box-border caret-transparent flex flex-col h-full leading-5 w-full pt-8 pb-24 px-5 md:text-base md:leading-6 md:pb-0 md:px-0'>
                    <div className='text-sm items-center box-border caret-transparent flex flex-col leading-5 max-w-screen-lg w-full mx-auto md:text-base md:leading-6'>
                      <h1 className='text-white text-[64px] font-medium box-border caret-transparent leading-[58px] text-left w-full mb-6 md:text-[120px] md:leading-[120px] md:w-min md:mb-8'>
                        Dress with{' '}
                        <span className='text-[64px] box-border caret-transparent leading-[58px] md:text-[120px] md:leading-[120px]'>
                          confidence
                        </span>
                      </h1>
                      <p className='text-white/60 text-base box-border caret-transparent leading-6 max-w-none text-left mb-6 md:text-xl md:leading-7 md:max-w-[675px] md:text-center md:mb-10'>
                        Your personal AI stylist that truly gets you - from the clothes in your closet to the looks you
                        love.
                      </p>
                      <span className='text-sm items-center box-border caret-transparent flex flex-col justify-center leading-5 gap-y-4 w-full mb-10 md:text-base md:leading-6 md:mb-16'>
                        <button className='text-lg font-medium items-center bg-white caret-transparent gap-x-3 flex leading-7 text-center text-nowrap px-8 py-6 rounded-full md:text-xl'>
                          <img
                            src='https://c.animaapp.com/mix0f2mjLv0JBv/assets/icon-2.svg'
                            alt='Icon'
                            className='text-lg box-border caret-transparent h-8 text-nowrap w-8 md:text-xl'
                          />
                          Download App
                        </button>
                        <button className='text-white text-lg font-medium bg-transparent caret-transparent block leading-7 text-center px-8 py-6 rounded-full border-solid border-white md:text-xl'>
                          Sign in
                        </button>
                      </span>
                    </div>

                    <span className='relative text-sm box-border caret-transparent block leading-5 max-w-screen-2xl w-full mx-auto md:text-base md:leading-6'>
                      {/* clothes sides (desktop) */}
                      <div className='absolute text-sm box-border caret-transparent hidden h-[806px] justify-between leading-5 w-full z-0 p-24 left-0 top-0 md:text-base md:flex md:leading-6'>
                        <div className='text-sm box-border caret-transparent gap-x-12 grid shrink-0 grid-flow-col grid-rows-[repeat(2,minmax(0px,1fr))] h-full justify-items-center leading-5 min-h-0 min-w-0 gap-y-12 md:text-base md:leading-6 md:min-h-[auto] md:min-w-[auto]'>
                          <img
                            src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838579/app-assets/landing/pedxfe1ptaxlhweogkw4.webp'
                            alt='DressShirt'
                            className='text-sm box-border caret-transparent h-full leading-5 max-w-full min-h-0 min-w-0 md:text-base md:leading-6 md:min-h-[auto] md:min-w-[auto]'
                          />
                          <img
                            src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838578/app-assets/landing/x2rsqssl0i3vc7k68gcd.webp'
                            alt='Skirt'
                            className='text-sm box-border caret-transparent h-full leading-5 max-w-full min-h-0 min-w-0 md:text-base md:leading-6 md:min-h-[auto] md:min-w-[auto]'
                          />
                          <img
                            src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838578/app-assets/landing/yej7ry8lwelwbnwuzz7p.webp'
                            alt='Leather'
                            className='text-sm box-border caret-transparent h-full leading-5 max-w-full min-h-0 min-w-0 md:text-base md:leading-6 md:min-h-[auto] md:min-w-[auto]'
                          />
                          <img
                            src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838579/app-assets/landing/scwnh4w6hmycge2v0bo6.webp'
                            alt='Top'
                            className='text-sm box-border caret-transparent h-full leading-5 max-w-full min-h-0 min-w-0 md:text-base md:leading-6 md:min-h-[auto] md:min-w-[auto]'
                          />
                        </div>

                        <div className='text-sm box-border caret-transparent gap-x-12 flex flex-col h-full leading-5 min-h-0 min-w-0 gap-y-12 md:text-base md:leading-6 md:min-h-[auto] md:min-w-[auto]'>
                          <img
                            src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838579/app-assets/landing/pedxfe1ptaxlhweogkw4.webp'
                            alt='DressShirt'
                            className='text-sm box-border caret-transparent h-3/6 leading-5 max-w-full min-h-0 min-w-0 md:text-base md:leading-6 md:min-h-[auto] md:min-w-[auto]'
                          />
                          <img
                            src='https://res.cloudinary.com/flagshipcloud/image/upload/v1692564634/app-assets/landing/Bottom6_qhnbm8.webp'
                            alt='Skirt'
                            className='text-sm box-border caret-transparent h-3/6 leading-5 max-w-full min-h-0 min-w-0 md:text-base md:leading-6 md:min-h-[auto] md:min-w-[auto]'
                          />
                        </div>

                        <div className='text-sm box-border caret-transparent gap-x-12 grid shrink-0 grid-flow-col grid-rows-[repeat(2,minmax(0px,1fr))] h-full justify-items-center leading-5 min-h-0 min-w-0 gap-y-12 md:text-base md:leading-6 md:min-h-[auto] md:min-w-[auto]'>
                          <img
                            src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838578/app-assets/landing/co9uynk9v3bsrvbkytxl.webp'
                            alt='ShoesAndGlasses'
                            className='text-sm box-border caret-transparent h-full leading-5 max-w-full min-h-0 min-w-0 md:text-base md:leading-6 md:min-h-[auto] md:min-w-[auto]'
                          />
                          <img
                            src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838578/app-assets/landing/kbvr4cvyihifymkgpgsc.webp'
                            alt='Blouson'
                            className='text-sm box-border caret-transparent h-full leading-5 max-w-full min-h-0 min-w-0 md:text-base md:leading-6 md:min-h-[auto] md:min-w-[auto]'
                          />
                          <img
                            src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838579/app-assets/landing/k5kzx6tz7lio6u0k3oja.webp'
                            alt='Blazer'
                            className='text-sm box-border caret-transparent h-full leading-5 max-w-full min-h-0 min-w-0 md:text-base md:leading-6 md:min-h-[auto] md:min-w-[auto]'
                          />
                          <img
                            src='https://res.cloudinary.com/flagshipcloud/image/upload/v1730838578/app-assets/landing/jt6rdcvn3qx2mgqey4x1.webp'
                            alt='Bag'
                            className='text-sm box-border caret-transparent h-full leading-5 max-w-full min-h-0 min-w-0 md:text-base md:leading-6 md:min-h-[auto] md:min-w-[auto]'
                          />
                        </div>
                      </div>

                      {/* phone video */}
                      <div className='text-sm backdrop-blur-lg bg-white/20 box-border caret-transparent leading-5 max-w-none w-full z-10 mx-0 p-3 rounded-[56px] md:text-base md:leading-6 md:max-w-[390px] md:mx-auto md:p-4'>
                        <video
                          autoPlay
                          muted
                          loop
                          playsInline
                          preload='metadata'
                          poster='https://res.cloudinary.com/flagshipcloud/image/upload/v1730839294/app-assets/landing/gp7yvukhgkr8uppo8bdr.webp'
                          className='text-sm box-border caret-transparent leading-5 max-w-full object-cover w-full rounded-[42px] md:text-base md:leading-6'
                        >
                          <source src='https://dce5qd200mu0y.cloudfront.net/landing-hero-video.mp4' type='video/mp4' />
                        </video>
                      </div>
                    </span>
                  </span>
                </section>

                {/* Featured Section */}
                <section className='text-sm bg-black box-border caret-transparent leading-5 w-full z-10 mt-0 md:text-base md:leading-6 md:-mt-4'>
                  <div className='text-sm items-center bg-white box-border caret-transparent flex flex-col justify-center leading-5 gap-y-[70px] w-full px-5 py-20 rounded-t-[48px] md:text-base md:leading-6 md:px-0 md:py-36'>
                    <p className='text-3xl box-border caret-transparent leading-9 text-left w-full md:text-5xl md:leading-[48px] md:w-[756px]'>
                      Featured in Vogue, Alta knows your wardrobe inside out, styling you for date nights
                      <img
                        src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1729721274/app-assets/vbjnol9siroshguq9dkt'
                        alt='Dress'
                        className='text-3xl box-border caret-transparent inline-block h-9 leading-9 max-w-full object-contain md:text-5xl md:h-[52px] md:leading-[48px]'
                      />
                      , job interviews
                      <img
                        src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1729721274/app-assets/v72fkixg1r42hmwc4149'
                        alt='Shirt'
                        className='text-3xl box-border caret-transparent inline-block h-9 leading-9 max-w-full object-contain md:text-5xl md:h-[52px] md:leading-[48px]'
                      />
                      , and everything in
                      <img
                        src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1730141750/app-assets/wca0avmbshmvcnheisfj'
                        alt='Sandals'
                        className='text-3xl box-border caret-transparent inline-block h-9 leading-9 max-w-full object-contain md:text-5xl md:h-[52px] md:leading-[48px]'
                      />
                      between.
                    </p>
                    <p className='text-3xl box-border caret-transparent leading-9 text-left w-full md:text-5xl md:leading-[48px] md:w-[756px]'>
                      Never be stressed getting dressed again. With Alta you&apos;ll always look
                      <img
                        src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1730141640/app-assets/b14asigjvfzskp4uipde'
                        alt='Necklace'
                        className='text-3xl box-border caret-transparent inline-block h-9 leading-9 max-w-full object-contain md:text-5xl md:h-[52px] md:leading-[48px]'
                      />
                      your best.
                    </p>
                  </div>
                </section>

                {/* Talk to Alta Section */}
                <section className='text-sm box-border caret-transparent leading-5 w-full mt-8 md:text-base md:leading-6'>
                  <section className='text-sm bg-white box-border caret-transparent leading-5 w-full py-4 rounded-b-[48px] md:text-base md:leading-6 md:pt-0 md:pb-24'>
                    <section className='text-sm box-border caret-transparent flex flex-col leading-5 max-w-screen-lg gap-y-4 w-full mx-auto md:text-base md:leading-6'>
                      <div className='text-sm bg-stone-50 box-border caret-transparent flex flex-col leading-5 rounded-3xl md:text-base md:leading-6'>
                        <div className='text-sm box-border caret-transparent leading-5 w-auto mt-8 mx-auto md:text-base md:leading-6 md:w-[756px] md:mt-32'>
                          <p className='text-3xl font-semibold box-border caret-transparent leading-9 md:text-[56px] md:leading-[62.72px]'>
                            Talk to Alta
                          </p>
                          <p className='text-neutral-600 text-3xl box-border caret-transparent leading-9 md:text-[56px] md:leading-[62.72px]'>
                            Get the perfect look
                          </p>
                          <p className='text-neutral-600 text-xl box-border caret-transparent leading-7 max-w-[420px] text-left mt-4 md:mt-6'>
                            Tell Alta your plans, Alta picks the ideal outfit. And you can adjust it until it&apos;s
                            just right.
                          </p>
                        </div>

                        <div className='relative text-sm box-border caret-transparent leading-5 w-full overflow-hidden mt-4 p-4 md:text-base md:leading-6 md:mt-[54px] md:pb-10'>
                          <div className='relative text-sm box-border caret-transparent leading-5 list-none w-full z-[1] overflow-hidden mx-auto md:text-base md:leading-6'>
                            <div className='relative text-sm caret-transparent flex h-full leading-5 translate-x-[-699.977px] w-full z-[1] md:text-base md:leading-6'>
                              <div className='relative text-sm box-border caret-transparent shrink-0 h-full leading-5 w-full mr-10 md:text-base md:leading-6 md:w-[45%]'>
                                <img
                                  src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1730143974/app-assets/hw5zinc5a1laqcrqwa9l'
                                  alt='date'
                                  className='text-sm box-border caret-transparent shrink-0 leading-5 max-w-full w-full rounded-3xl md:text-base md:leading-6'
                                />
                              </div>
                              <div className='relative text-sm box-border caret-transparent shrink-0 h-full leading-5 w-full mr-10 md:text-base md:leading-6 md:w-[45%]'>
                                <img
                                  src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1730143976/app-assets/ndwdr1bzl4vizebhmzok'
                                  alt='trip'
                                  className='text-sm box-border caret-transparent shrink-0 leading-5 max-w-full w-full rounded-3xl md:text-base md:leading-6'
                                />
                              </div>
                              <div className='relative text-sm box-border caret-transparent shrink-0 h-full leading-5 w-full mr-10 md:text-base md:leading-6 md:w-[45%]'>
                                <img
                                  src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1730143976/app-assets/euwyfcxahysg6wbnvvaf.webp'
                                  alt='brunch'
                                  className='text-sm box-border caret-transparent shrink-0 leading-5 max-w-full w-full rounded-3xl md:text-base md:leading-6'
                                />
                              </div>
                              <div className='relative text-sm box-border caret-transparent shrink-0 h-full leading-5 w-full ml-0 mr-10 md:text-base md:leading-6 md:w-[45%] md:ml-10'>
                                <img
                                  src='https://res.cloudinary.com/flagshipcloud/image/upload/f_auto/q_auto:best/v1730143976/app-assets/wbih2npeoztxfengdzwr'
                                  alt='work'
                                  className='text-sm box-border caret-transparent shrink-0 leading-5 max-w-full w-full rounded-3xl md:text-base md:leading-6'
                                />
                              </div>
                            </div>
                          </div>

                          <div className='absolute text-white text-4xl backdrop-blur-xl bg-black/10 box-border caret-transparent leading-10 translate-x-[-50%] z-10 px-8 py-6 rounded-full left-2/4 bottom-20'>
                            <div className='box-border caret-transparent'>
                              <span className='box-border caret-transparent'>Mimosas &amp; Waffl</span>
                              <span className='box-border caret-transparent ml-px'>|</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <span className='text-sm box-border caret-transparent gap-x-4 grid grid-cols-[repeat(2,minmax(0px,1fr))] leading-5 w-full md:text-base md:leading-6'>
                        <div className='text-sm bg-stone-50 box-border caret-transparent flex flex-col leading-5 w-full p-12 rounded-3xl md:text-base md:leading-6'>
                          <video
                            autoPlay
                            loop
                            playsInline
                            className='text-sm box-border caret-transparent leading-5 max-w-full w-full mt-12 mb-0 md:text-base md:leading-6 md:mt-0 md:mb-12'
                          >
                            <source
                              src='https://res.cloudinary.com/flagshipcloud/video/upload/v1738086738/landing/CleanShot_2025-01-28_at_18.49.36_btdtij.mov'
                              type='video/mp4'
                            />
                          </video>
                          <p className='text-3xl box-border caret-transparent leading-9'>Rediscover your wardrobe</p>
                          <p className='text-neutral-600 text-3xl box-border caret-transparent leading-9'>
                            See all your clothes in one place.
                          </p>
                        </div>

                        <div className='text-sm bg-stone-50 box-border caret-transparent flex flex-col leading-5 w-full p-12 rounded-3xl md:text-base md:leading-6'>
                          <video
                            autoPlay
                            loop
                            playsInline
                            className='text-sm box-border caret-transparent leading-5 max-w-full w-full mt-12 mb-0 md:text-base md:leading-6 md:mt-0 md:mb-12'
                          >
                            <source
                              src='https://res.cloudinary.com/flagshipcloud/video/upload/v1738086737/landing/CleanShot_2025-01-28_at_18.50.09_tsulw1.mov'
                              type='video/mp4'
                            />
                          </video>
                          <p className='text-3xl box-border caret-transparent leading-9'>Try it on your avatar</p>
                          <p className='text-neutral-600 text-3xl box-border caret-transparent leading-9'>
                            See how to style potential new pieces with your closet.
                          </p>
                        </div>
                      </span>
                    </section>
                  </section>
                </section>

                {/* Trending Section */}
                <section className='text-sm bg-black box-border caret-transparent leading-5 w-full mt-8 md:text-base md:leading-6'>
                  <section className='text-sm bg-white box-border caret-transparent leading-5 w-full pt-12 pb-24 rounded-b-[48px] md:text-base md:leading-6 md:pt-0'>
                    <div className='text-sm box-border caret-transparent leading-5 max-w-screen-lg w-full mx-auto px-5 md:text-base md:leading-6 md:px-0'>
                      <div className='text-sm box-border caret-transparent flex flex-col leading-5 max-w-none w-full ml-0 md:text-base md:leading-6 md:max-w-[650px] md:ml-[10%]'>
                        <p className='text-[40px] font-medium box-border caret-transparent leading-[49.6px] md:text-[56px] md:leading-[63px]'>
                          Setting the trend
                        </p>
                        <p className='text-neutral-600 text-[40px] box-border caret-transparent tracking-[-1px] leading-[49.6px] md:text-[56px] md:tracking-[-1.4px] md:leading-[63px]'>
                          Join the world&apos;s most stylish people using Alta
                        </p>
                      </div>
                    </div>
                  </section>
                </section>

                {/* Style Goal Section */}
                <section className='text-sm box-border caret-transparent leading-5 w-full md:text-base md:leading-6'>
                  <div className='relative text-sm bg-neutral-950 box-border caret-transparent flex justify-center leading-5 pt-20 pb-6 md:text-base md:bg-stone-950 md:leading-6 md:pt-36'>
                    <div className='text-sm box-border caret-transparent flex flex-col leading-5 max-w-screen-lg w-full px-5 md:text-base md:items-center md:leading-6 md:px-0'>
                      <p className='text-white text-[64px] font-medium box-border caret-transparent leading-[59px] text-left w-full md:text-[88px] md:leading-[81px] md:text-center md:w-fit'>
                        What&apos;s your
                      </p>
                      <p className='text-white text-[64px] box-border caret-transparent leading-[59px] text-left w-full md:text-[88px] md:leading-[81px] md:text-center md:w-fit'>
                        style goal?
                      </p>

                      <div className='text-sm box-border caret-transparent flex flex-col leading-5 gap-y-3 mt-12 md:text-base md:items-center md:leading-6 md:mt-20'>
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
                            className='text-white text-2xl bg-zinc-900 box-border caret-transparent block leading-8 text-center w-fit px-10 py-6 rounded-full md:text-3xl md:leading-9'
                          >
                            {text}
                          </Link>
                        ))}
                      </div>

                      <div className='text-sm box-border caret-transparent leading-5 z-10 mt-[120px] mx-auto md:text-base md:leading-6 md:mx-0'>
                        <img
                          src='https://c.animaapp.com/mix0f2mjLv0JBv/assets/icon-3.svg'
                          alt='Icon'
                          className='text-sm box-border caret-transparent h-[69px] leading-5 w-[238px] md:text-base md:leading-6'
                        />
                      </div>

                      <div className='text-sm box-border caret-transparent flex flex-col leading-5 w-full z-10 mt-20 md:text-base md:items-center md:flex-row-reverse md:justify-between md:leading-6'>
                        <span className='text-sm box-border caret-transparent gap-x-6 flex leading-5 md:text-base md:leading-6'>
                          <a
                            href='https://www.instagram.com/alta/'
                            aria-label='Instagram'
                            className='text-sm box-border caret-transparent block leading-5 md:text-base md:leading-6'
                          >
                            <img
                              src='https://c.animaapp.com/mix0f2mjLv0JBv/assets/icon-4.svg'
                              alt='Instagram'
                              className='text-sm box-border caret-transparent h-[25px] leading-5 w-6 md:text-base md:leading-6'
                            />
                          </a>
                          <a
                            href='https://www.tiktok.com/@altadaily'
                            aria-label='TikTok'
                            className='text-sm box-border caret-transparent block leading-5 md:text-base md:leading-6'
                          >
                            <img
                              src='https://c.animaapp.com/mix0f2mjLv0JBv/assets/icon-5.svg'
                              alt='TikTok'
                              className='text-sm box-border caret-transparent h-[21px] leading-5 w-[18px] md:text-base md:leading-6'
                            />
                          </a>
                        </span>

                        <span className='text-sm box-border caret-transparent gap-x-8 flex leading-5 mt-8 md:text-base md:leading-6 md:mt-0'>
                          <img
                            src='https://c.animaapp.com/mix0f2mjLv0JBv/assets/icon-1.svg'
                            alt='Logo'
                            className='text-sm box-border caret-transparent h-[28.8px] leading-5 w-[68px] md:text-base md:leading-6'
                          />
                          <a
                            href='https://www.altadaily.com/privacy'
                            className='text-sm box-border caret-transparent block leading-5 md:text-base md:leading-6'
                          >
                            <span className='text-zinc-500 text-lg box-border caret-transparent leading-7'>
                              Privacy Policy
                            </span>
                          </a>
                          <a
                            href='https://www.altadaily.com/terms-conditions'
                            className='text-sm box-border caret-transparent block leading-5 md:text-base md:leading-6'
                          >
                            <span className='text-zinc-500 text-lg box-border caret-transparent leading-7'>Terms</span>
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
    </div>
  )
}
