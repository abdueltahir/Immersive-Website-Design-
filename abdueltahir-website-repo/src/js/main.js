import { initCursor } from './cursor.js';
import { initThemeToggle } from './theme-toggle.js';
import { initShaderBackground } from './animations/shader-background.js';
import { initScrollAnimations } from './animations/scroll-animations.js';
import { initAcademiaAnimations } from './animations/academia-animations.js';

document.addEventListener('DOMContentLoaded', () => {
    initCursor();
    initThemeToggle();
    initShaderBackground();
    initScrollAnimations();
    initAcademiaAnimations();
});
