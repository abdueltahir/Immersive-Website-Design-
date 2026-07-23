import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initScrollAnimations() {
    gsap.registerPlugin(ScrollTrigger);

    // Nav reveal
    const nav = document.querySelector('nav');
    ScrollTrigger.create({ start: 'top -100', onEnter: () => nav.classList.add('visible'), onLeaveBack: () => nav.classList.remove('visible') });

    // Reveal elements on scroll
    gsap.utils.toArray('.reveal').forEach(el => {
        gsap.to(el, { opacity: 1, y: 0, duration: 1, ease: 'power2.out',
            scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none none' }
        });
    });

    // Lightning bolt stroke draw
    gsap.to('.lightning-bolt', {
        strokeDashoffset: 0, duration: 0.8, ease: 'power2.in',
        scrollTrigger: { trigger: '.experience', start: 'top 60%', toggleActions: 'play none none reset' }
    });

    // "I" → "!" morph on scroll
    const charI = document.querySelector('.char-i');
    if (charI) {
        ScrollTrigger.create({
            trigger: '#about', start: 'top 30%',
            onEnter: () => {
                const orig = charI.querySelector('.original-i');
                const excl = charI.querySelector('.exclaim');
                gsap.to(orig, { opacity: 0, y: -20, duration: 0.3 });
                excl.style.display = 'inline-block';
                gsap.fromTo(excl, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4, delay: 0.2 });
            },
            onLeaveBack: () => {
                const orig = charI.querySelector('.original-i');
                const excl = charI.querySelector('.exclaim');
                gsap.to(orig, { opacity: 1, y: 0, duration: 0.3 });
                gsap.to(excl, { opacity: 0, duration: 0.2, onComplete: () => excl.style.display = 'none' });
            }
        });
    }

    // Horizontal scroll for experience
    const track = document.querySelector('.horiz-track');
    const wrapper = document.querySelector('.horiz-wrapper');
    if (track && wrapper) {
        const totalWidth = track.scrollWidth - window.innerWidth + 100;
        gsap.to(track, {
            x: -totalWidth, ease: 'none',
            scrollTrigger: { trigger: wrapper, start: 'top top', end: () => '+=' + (totalWidth * 1.3), scrub: 0.8, pin: true, anticipatePin: 1, invalidateOnRefresh: true }
        });
    }
}
