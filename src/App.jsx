import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollSmoother } from 'gsap/ScrollSmoother';
import { SplitText } from 'gsap/SplitText';
import Header from './components/Header';
import Loader from './components/Loader';
import Cursor from './components/Cursor';
import LiquidGlassFilter from './components/LiquidGlassFilter';
import HeroSection from './components/HeroSection';
import ExpertiseSection from './components/ExpertiseSection';
import ProjectsSection from './components/ProjectsSection';
import AboutSection from './components/AboutSection';
import ContactSection from './components/ContactSection';
import LithoCanvas from './three/LithoCanvas';

gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText);

export default function App() {
  const loaderRef = useRef(null);
  const counterRef = useRef(null);
  const cursorRef = useRef(null);
  const navRef = useRef(null);
  const sceneApiRef = useRef(null);
  const smootherRef = useRef(null);
  const sceneCtxRef = useRef(null);
  const introStartedRef = useRef(false);

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const fitTitle = useCallback(() => {
    const h1 = document.getElementById('main-title');
    if (!h1 || !h1.parentElement) return;
    const container = h1.parentElement;
    const cs = getComputedStyle(container);
    const availableWidth =
      container.clientWidth -
      parseFloat(cs.paddingLeft || '0') -
      parseFloat(cs.paddingRight || '0');

    h1.style.fontSize = '100px';
    h1.style.display = 'inline-block';
    h1.style.width = 'auto';
    const measuredWidth = h1.getBoundingClientRect().width;
    h1.style.fontSize = '';
    h1.style.display = '';
    h1.style.width = '';

    if (measuredWidth > 0 && availableWidth > 0) {
      const fitted = Math.min(
        (100 * availableWidth) / measuredWidth,
        window.innerHeight * 0.26
      );
      document.documentElement.style.setProperty('--fit', `${fitted}px`);
    }
  }, []);

  const scrollToHash = useCallback(
    (hash) => {
      if (!hash || !hash.startsWith('#')) return;
      if (smootherRef.current) {
        smootherRef.current.scrollTo(hash, true);
      } else {
        const target = document.querySelector(hash);
        if (target) {
          target.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
          });
        }
      }
    },
    [prefersReducedMotion]
  );

  const runIntro = useCallback(() => {
    if (introStartedRef.current) return;
    introStartedRef.current = true;

    const sceneApi = sceneApiRef.current;
    const loader = loaderRef.current;
    const mainTitle = document.getElementById('main-title');
    const mainDesc = document.getElementById('main-description');
    const header = document.getElementById('main-header');
    const content = document.getElementById('content');

    if (prefersReducedMotion) {
      if (loader) gsap.set(loader, { display: 'none' });
      gsap.set([header, content, mainTitle, mainDesc], {
        autoAlpha: 1,
        opacity: 1,
      });
      if (sceneApi) {
        sceneApi.sharedUniforms.uIntro.value = 1;
        sceneApi.grainUniforms.uIntro.value = 1;
        sceneApi.camera.position.z = 12;
      }
      return;
    }

    const loaderSplit = loader
      ? SplitText.create(loader, { type: 'chars' })
      : null;

    const titleSplit = mainTitle
      ? SplitText.create(mainTitle, { type: 'words,lines' })
      : null;
    if (titleSplit) {
      gsap.set(titleSplit.lines, { overflow: 'hidden' });
      gsap.set(titleSplit.words, { display: 'inline-block' });
    }

    const descSplit = mainDesc
      ? SplitText.create(mainDesc, { type: 'words,chars' })
      : null;

    const tl = gsap.timeline();

    if (loaderSplit?.chars?.length) {
      tl.to(
        loaderSplit.chars,
        {
          y: 200,
          autoAlpha: 0,
          duration: 0.8,
          ease: 'back.in(1.7)',
          stagger: { amount: 0.5 },
          onComplete: () => {
            if (loader) loader.style.display = 'none';
          },
        },
        0
      );
    }

    if (content) {
      tl.to(content, { autoAlpha: 1, duration: 0.5 }, 0.5);
    }

    if (sceneApi) {
      tl.to(
        sceneApi.camera.position,
        { z: 12, duration: 3, ease: 'power4.out' },
        0.5
      );
      tl.to(
        [sceneApi.sharedUniforms.uIntro, sceneApi.grainUniforms.uIntro],
        { value: 1, duration: 3, ease: 'power4.out' },
        1.3
      );
    }

    if (titleSplit?.words?.length) {
      tl.set(mainTitle, { opacity: 1 }, 1.75);
      tl.from(
        titleSplit.words,
        {
          y: 200,
          rotate: 15,
          duration: 1,
          stagger: 0.1,
          ease: 'power4.out',
        },
        1.75
      );
    }

    if (descSplit?.chars?.length) {
      tl.set(mainDesc, { opacity: 1 }, 2.0);
      tl.from(
        descSplit.chars,
        {
          y: 50,
          rotate: 15,
          opacity: 0,
          duration: 0.5,
          stagger: { amount: 0.5 },
          ease: 'power4.out',
        },
        2.0
      );
    }

    if (header) {
      tl.fromTo(
        header,
        { opacity: 0, y: -50 },
        {
          opacity: 1,
          y: 0,
          duration: 1,
          ease: 'power4.out',
          clearProps: 'transform,opacity',
        },
        2.0
      );
      tl.set(header, { opacity: 1 }, 3.0);
    }
  }, [prefersReducedMotion]);

  const handleProgress = useCallback(
    (pct) => {
      if (pct === 25) {
        fitTitle();
      }

      if (prefersReducedMotion) {
        if (pct === 100) runIntro();
        return;
      }

      const counterEl = counterRef.current;
      if (!counterEl) return;

      gsap.to(counterEl, {
        duration: 1,
        innerText: pct,
        snap: { innerText: 1 },
        ease: 'power1.out',
        overwrite: true,
        onComplete: pct === 100 ? runIntro : undefined,
      });
    },
    [fitTitle, prefersReducedMotion, runIntro]
  );

  const setupScrollAndInteractions = useCallback(
    (sceneApi) => {
      if (sceneCtxRef.current) {
        sceneCtxRef.current.revert();
        sceneCtxRef.current = null;
      }
      if (smootherRef.current) {
        smootherRef.current.kill();
        smootherRef.current = null;
      }

      sceneCtxRef.current = gsap.context(() => {
        const isMobile = window.innerWidth <= 768;
        const stopScale = isMobile ? 0.5 : 1;

        if (!prefersReducedMotion) {
          smootherRef.current = ScrollSmoother.create({
            wrapper: '#smooth-wrapper',
            content: '#smooth-content',
            smooth: 1.5,
            speed: 1,
            smoothTouch: 0.2,
            effects: true,
          });
          smootherRef.current.scrollTo(0, false);
        }

        const expertiseEl = document.getElementById('expertise');
        const projectsEl = document.getElementById('projects');
        const aboutEl = document.getElementById('about');

        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const yExp = expertiseEl ? expertiseEl.offsetTop : maxScroll * 0.3;
        const yProj = projectsEl ? projectsEl.offsetTop : maxScroll * 0.6;
        const yAbout = aboutEl
          ? Math.min(aboutEl.offsetTop + (isMobile ? 40 : 120), maxScroll)
          : maxScroll;

        // Scroll distances:
        // 0 -> yExp: Laptop morphs to Document </>
        // yExp -> yProjEnd (past projects header/tiles): Document </> stays intact & shifts right
        // yProjEnd -> yAbout: Document </> bursts & morphs into @ Symbol for About/Connect
        const yProjHold = Math.min(
          yProj + Math.max(80, (yAbout - yProj) * 0.28),
          yAbout - 80
        );
        const totalDist = Math.max(300, yAbout);

        const d1 = Math.max(0.05, yExp / totalDist);
        const dHold = Math.max(0.05, (yProjHold - yExp) / totalDist);
        const d2 = Math.max(0.05, (totalDist - yProjHold) / totalDist);

        // Morph timeline: Laptop (0) -> Document </> (0.5, held through Projects) -> @ Symbol (1.0 in About)
        const morphTl = gsap.timeline({
          scrollTrigger: {
            trigger: '#content',
            scrub: prefersReducedMotion ? true : 1,
            start: 'top top',
            end: `+=${totalDist}`,
            invalidateOnRefresh: true,
          },
        });
        morphTl.to(sceneApi.sharedUniforms.uProgress, {
          value: 0.5,
          duration: d1,
          ease: 'none',
        });
        morphTl.to(sceneApi.sharedUniforms.uProgress, {
          value: 0.5,
          duration: dHold,
          ease: 'none',
        });
        morphTl.to(sceneApi.sharedUniforms.uProgress, {
          value: 1,
          duration: d2,
          ease: 'none',
        });

        // Object path: Portrait (Hero) -> Document </> (Expertise -> Projects) -> @ Symbol (About/Connect)
        sceneApi.cloud.position.set(0, 2.95 * stopScale, 0);
        const pathTl = gsap.timeline({
          scrollTrigger: {
            trigger: '#content',
            scrub: prefersReducedMotion ? true : 1,
            start: 'top top',
            end: `+=${totalDist}`,
            invalidateOnRefresh: true,
          },
        });
        pathTl.to(sceneApi.cloud.position, {
          x: 0,
          y: -0.95 * stopScale,
          z: 0,
          duration: d1,
          ease: prefersReducedMotion ? 'none' : 'power3.inOut',
        });
        pathTl.to(sceneApi.cloud.position, {
          x: 4.85 * stopScale,
          y: 0.35 * stopScale,
          z: 0,
          duration: dHold,
          ease: prefersReducedMotion ? 'none' : 'power2.inOut',
        });
        pathTl.to(sceneApi.cloud.position, {
          x: 4.85 * stopScale,
          y: -0.15 * stopScale,
          z: 0,
          duration: d2,
          ease: prefersReducedMotion ? 'none' : 'power3.inOut',
        });

        // Background dust rotation
        gsap.to(sceneApi.dust.rotation, {
          x: Math.PI * 2,
          y: Math.PI * 2,
          ease: 'none',
          scrollTrigger: {
            trigger: document.body,
            start: 'top top',
            end: 'bottom bottom',
            scrub: prefersReducedMotion ? true : 1,
          },
        });

        ScrollTrigger.refresh();
      });
    },
    [prefersReducedMotion]
  );

  const handleSceneReady = useCallback(
    (sceneApi) => {
      sceneApiRef.current = sceneApi;
      setupScrollAndInteractions(sceneApi);
    },
    [setupScrollAndInteractions]
  );

  useEffect(() => {
    const ctx = gsap.context(() => {
      const isMobile = window.innerWidth <= 768;
      let disposed = false;
      fitTitle();

      // Scroll-triggered text reveals (.words-splitted) after fonts load
      const splittedEls = document.querySelectorAll('.words-splitted');
      const revealSplits = [];
      document.fonts.ready.then(() => {
        if (disposed) return;
        fitTitle();

        splittedEls.forEach((el) => {
          if (prefersReducedMotion) return;
          const split = SplitText.create(el, { type: 'words,chars' });
          revealSplits.push(split);
          gsap.set(split.words, {
            overflow: 'hidden',
            display: 'inline-block',
            paddingBottom: '0.08em',
            marginBottom: '-0.08em',
          });
          gsap.set(split.chars, {
            display: 'inline-block',
            autoAlpha: 0,
            y: 100,
          });

          const amount = Number(el.dataset.amount || 1);
          gsap.to(split.chars, {
            y: 0,
            rotate: 0,
            autoAlpha: 1,
            duration: 0.8,
            stagger: { amount: amount / 2 },
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: isMobile ? 'top 60%' : 'top 90%',
              once: true,
            },
          });
        });

        ScrollTrigger.refresh();
      });

      // Anchor links (excluding dropdown links which handle menu closing themselves)
      const anchors = Array.from(
        document.querySelectorAll('a[href^="#"]:not([data-dropdown-link])')
      );
      const onAnchorClick = (e) => {
        const href = e.currentTarget.getAttribute('href');
        if (href && href.startsWith('#')) {
          e.preventDefault();
          scrollToHash(href);
        }
      };
      anchors.forEach((a) => a.addEventListener('click', onAnchorClick));

      // Infinite marquees (.strip)
      const strips = Array.from(document.querySelectorAll('.strip'));
      const stripCleanups = [];

      strips.forEach((strip) => {
        const orig = strip.dataset.origHtml || strip.innerHTML;
        strip.dataset.origHtml = orig;
        strip.innerHTML = orig.repeat(4);

        const dur = Number(strip.dataset.duration || 30);
        const reverse = strip.dataset.direction === 'reverse';

        const tween = gsap.to(strip, {
          keyframes: { xPercent: reverse ? [-25, 0] : [0, -25] },
          duration: dur,
          repeat: -1,
          ease: 'none',
          paused: prefersReducedMotion,
        });

        const onEnter = () => {
          if (prefersReducedMotion) return;
          gsap.to(tween, {
            timeScale: 0.15,
            duration: 0.5,
            ease: 'power3.out',
            overwrite: true,
          });
        };
        const onLeave = () => {
          if (prefersReducedMotion) return;
          gsap.to(tween, {
            timeScale: 1,
            duration: 0.5,
            ease: 'power3.out',
            overwrite: true,
          });
        };

        strip.addEventListener('mouseenter', onEnter);
        strip.addEventListener('mouseleave', onLeave);
        stripCleanups.push(() => {
          strip.removeEventListener('mouseenter', onEnter);
          strip.removeEventListener('mouseleave', onLeave);
          tween.kill();
        });
      });

      // Resize listener for title fit + ScrollTrigger refresh
      ScrollTrigger.refresh();
      let resizeTimer = 0;
      const onResize = () => {
        fitTitle();
        clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          ScrollTrigger.refresh();
        }, 150);
      };
      window.addEventListener('resize', onResize, { passive: true });

      // 9s failsafe
      const failsafeId = window.setTimeout(() => {
        const header = document.getElementById('main-header');
        const content = document.getElementById('content');
        const mainTitle = document.getElementById('main-title');
        const mainDesc = document.getElementById('main-description');
        const loader = loaderRef.current;

        const contentHidden =
          content && parseFloat(getComputedStyle(content).opacity) < 0.5;
        const headerHidden =
          header && parseFloat(getComputedStyle(header).opacity) < 0.5;

        if (contentHidden || headerHidden) {
          if (loader) loader.style.display = 'none';
          gsap.set([header, content, mainTitle, mainDesc], {
            autoAlpha: 1,
            opacity: 1,
          });
          if (sceneApiRef.current) {
            sceneApiRef.current.sharedUniforms.uIntro.value = 1;
            sceneApiRef.current.grainUniforms.uIntro.value = 1;
            sceneApiRef.current.camera.position.z = 12;
          }
        }
      }, 9000);

      return () => {
        disposed = true;
        revealSplits.forEach((s) => s.revert());
        window.clearTimeout(failsafeId);
        window.clearTimeout(resizeTimer);
        window.removeEventListener('resize', onResize);
        anchors.forEach((a) => a.removeEventListener('click', onAnchorClick));
        stripCleanups.forEach((fn) => fn());
      };
    });

    return () => {
      ctx.revert();
      if (sceneCtxRef.current) {
        sceneCtxRef.current.revert();
        sceneCtxRef.current = null;
      }
      if (smootherRef.current) {
        smootherRef.current.kill();
        smootherRef.current = null;
      }
      ScrollTrigger.getAll().forEach((st) => st.kill());
    };
  }, [fitTitle, prefersReducedMotion, scrollToHash]);

  return (
    <>
      <LiquidGlassFilter navRef={navRef} />

      <LithoCanvas
        cursorRef={cursorRef}
        prefersReducedMotion={prefersReducedMotion}
        onSceneReady={handleSceneReady}
        onProgress={handleProgress}
      />

      <Header navRef={navRef} onNavigate={scrollToHash} />
      <Loader loaderRef={loaderRef} counterRef={counterRef} />
      <Cursor cursorRef={cursorRef} />

      <div id="smooth-wrapper">
        <div id="smooth-content">
          <main id="content">
            <HeroSection />
            <ExpertiseSection />
            <ProjectsSection />
            <AboutSection />
            <ContactSection />
            <div id="end" />
          </main>
        </div>
      </div>
    </>
  );
}
