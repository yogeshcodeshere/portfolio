import React, { useEffect, useRef, useState, useCallback } from 'react';
import gsap from 'gsap';

const NAV_ITEMS = [
  { key: 'home', label: 'Home', href: '#home' },
  { key: 'expertise', label: 'Expertise', href: '#expertise' },
  { key: 'projects', label: 'Projects', href: '#projects' },
  { key: 'about', label: 'About', href: '#about' },
  { key: 'connect', label: "Let's Connect", href: '#connect' },
];

export default function Header({ navRef, onNavigate }) {
  const dropdownRef = useRef(null);
  const navListRef = useRef(null);
  const tlRef = useRef(null);
  const isOpenRef = useRef(false);
  const [activeKey, setActiveKey] = useState('home');
  const [bubble, setBubble] = useState({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    visible: false,
  });

  const updateBubblePosition = useCallback((key) => {
    const list = navListRef.current;
    if (!list) return;

    const candidates = list.querySelectorAll(`[data-nav-key="${key}"]`);
    let targetEl = null;
    for (const el of candidates) {
      if (el.offsetParent !== null && el.getBoundingClientRect().width > 0) {
        targetEl = el;
        break;
      }
    }

    if (!targetEl) {
      setBubble((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    const listRect = list.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();

    setBubble({
      x: targetRect.left - listRect.left,
      y: targetRect.top - listRect.top,
      w: targetRect.width,
      h: targetRect.height,
      visible: true,
    });
  }, []);

  // Track which section is currently scrolled into view
  useEffect(() => {
    let raf = 0;
    const detectActiveSection = () => {
      raf = 0;
      const vh = window.innerHeight;
      const threshold = vh * 0.42;

      const endEl = document.getElementById('end');
      if (endEl && endEl.getBoundingClientRect().top <= vh * 0.92) {
        setActiveKey('connect');
        return;
      }

      const ids = ['home', 'expertise', 'projects', 'about', 'connect'];
      let current = 'home';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= threshold) {
          current = id;
        }
      }
      setActiveKey(current);
    };

    const scheduleDetect = () => {
      if (!raf) raf = requestAnimationFrame(detectActiveSection);
    };

    detectActiveSection();
    window.addEventListener('scroll', scheduleDetect, { passive: true });
    window.addEventListener('resize', scheduleDetect, { passive: true });
    gsap.ticker.add(scheduleDetect);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', scheduleDetect);
      window.removeEventListener('resize', scheduleDetect);
      gsap.ticker.remove(scheduleDetect);
    };
  }, []);

  // Re-measure bubble whenever activeKey, font loading, or nav size changes
  useEffect(() => {
    updateBubblePosition(activeKey);
    document.fonts.ready.then(() => updateBubblePosition(activeKey));

    const list = navListRef.current;
    if (!list) return;
    const ro = new ResizeObserver(() => updateBubblePosition(activeKey));
    ro.observe(list);
    return () => ro.disconnect();
  }, [activeKey, updateBubblePosition]);

  useEffect(() => {
    const dropdown = dropdownRef.current;
    if (!dropdown) return;

    const items = dropdown.querySelectorAll('li');

    const tl = gsap.timeline({
      paused: true,
      onStart: () => {
        gsap.set(dropdown, { autoAlpha: 1 });
      },
      onReverseComplete: () => {
        gsap.set(dropdown, { autoAlpha: 0 });
        isOpenRef.current = false;
      },
    });

    tl.fromTo(
      dropdown,
      { backgroundColor: 'rgba(12, 10, 7, 0)' },
      {
        backgroundColor: 'rgba(12, 10, 7, 0.9)',
        duration: 0.35,
        ease: 'power2.out',
      },
      0
    );

    tl.from(
      items,
      {
        duration: 0.45,
        ease: 'back.out(1.7)',
        autoAlpha: 0,
        y: -36,
        stagger: { amount: 0.18 },
      },
      0
    );

    tlRef.current = tl;

    return () => {
      tl.kill();
    };
  }, []);

  const handleToggle = (e) => {
    if (window.innerWidth > 1023) return;
    e.stopPropagation();
    const tl = tlRef.current;
    if (!tl) return;
    if (isOpenRef.current) {
      isOpenRef.current = false;
      tl.reverse();
    } else {
      isOpenRef.current = true;
      tl.play();
    }
  };

  const handleDropdownLink = (e, item) => {
    e.preventDefault();
    isOpenRef.current = false;
    tlRef.current?.reverse();
    setActiveKey(item.key);
    onNavigate?.(item.href);
  };

  return (
    <header id="main-header">
      <nav className="glass-nav" ref={navRef} aria-label="Primary navigation">
        <span className="glass-backdrop glass-backdrop-nav" aria-hidden="true" />

        <ul className="nav-list" ref={navListRef}>
          <li
            className="nav-active-bubble"
            aria-hidden="true"
            style={{
              transform: `translate3d(${bubble.x}px, ${bubble.y}px, 0)`,
              width: `${bubble.w}px`,
              height: `${bubble.h}px`,
              opacity: bubble.visible ? 1 : 0,
            }}
          />

          {NAV_ITEMS.map((item) => (
            <li key={item.key} className="nav-desktop-item">
              <a
                href={item.href}
                data-nav-key={item.key}
                className={`nav-link${activeKey === item.key ? ' is-active' : ''}`}
                onClick={() => setActiveKey(item.key)}
              >
                {item.label}
              </a>
            </li>
          ))}

          <li className="nav-mobile-row">
            <a
              href="#home"
              data-nav-key="home"
              className={`nav-link${activeKey === 'home' ? ' is-active' : ''}`}
              onClick={() => setActiveKey('home')}
            >
              Home
            </a>
            <a
              href="#projects"
              data-nav-key="projects"
              className={`nav-link${activeKey === 'projects' ? ' is-active' : ''}`}
              onClick={() => setActiveKey('projects')}
            >
              Projects
            </a>
            <span
              className="burger"
              aria-label="Menu"
              role="button"
              tabIndex={0}
              onClick={handleToggle}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleToggle(e);
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M3 6h18M3 12h18M3 18h18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </li>
        </ul>
      </nav>

      <ul className="dropdown" ref={dropdownRef}>
        {NAV_ITEMS.map((item) => (
          <li key={item.key}>
            <a
              href={item.href}
              data-dropdown-link="true"
              onClick={(e) => handleDropdownLink(e, item)}
            >
              {item.label}
            </a>
          </li>
        ))}
        <li
          className="close"
          onClick={(e) => {
            e.stopPropagation();
            isOpenRef.current = false;
            tlRef.current?.reverse();
          }}
        >
          <span>close</span>
        </li>
      </ul>
    </header>
  );
}
