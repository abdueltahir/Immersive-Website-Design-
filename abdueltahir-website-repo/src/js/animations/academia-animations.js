import anime from 'animejs';

export function initAcademiaAnimations() {
    // Bagel Slicer - rotating blade
    anime({ targets: '#bagel-blade', rotate: [0, 360], duration: 3000, easing: 'linear', loop: true, transformOrigin: '100px 100px' });

    // Thermal rings - pulsing outward
    anime({ targets: '.thermal-ring', scale: [1, 1.15], opacity: [0.8, 0.1], duration: 2000, delay: anime.stagger(300), easing: 'easeOutSine', loop: true, direction: 'alternate' });

    // Turbine blades - spinning
    anime({ targets: '#turbine-blades', rotate: [0, 360], duration: 2000, easing: 'linear', loop: true, transformOrigin: '100px 100px' });

    // CARLA car - moving along highway
    anime({ targets: '#carla-car', translateX: [0, 120], duration: 4000, easing: 'easeInOutSine', loop: true, direction: 'alternate' });
    anime({ targets: '.lidar-ray', opacity: [0.2, 0.8], duration: 800, delay: anime.stagger(200), easing: 'easeInOutSine', loop: true, direction: 'alternate' });

    // Steam particles - floating up
    anime({ targets: '.steam-particle', translateY: [-80, 0], opacity: [0, 1, 0], duration: 3000, delay: anime.stagger(500), easing: 'easeOutSine', loop: true });

    // Robot arm - pick and place timeline
    const robotTimeline = anime.timeline({ loop: true });
    robotTimeline
        .add({ targets: '#robot-arm', rotate: [0, 30], duration: 1000, easing: 'easeInOutQuad', transformOrigin: '60px 100px' })
        .add({ targets: '#robot-ball', translateY: [-40, 0], duration: 800, easing: 'easeInOutQuad' })
        .add({ targets: '#robot-arm', rotate: [30, -10], duration: 1200, easing: 'easeInOutQuad', transformOrigin: '60px 100px' })
        .add({ targets: '#robot-ball', translateY: [0, -40], duration: 800, easing: 'easeInOutQuad' });

    // Heat waves - propagating left to right
    anime({ targets: '.heat-wave', translateX: [0, 30], opacity: [0.8, 0.2], duration: 2500, delay: anime.stagger(400), easing: 'easeInOutSine', loop: true });
}
