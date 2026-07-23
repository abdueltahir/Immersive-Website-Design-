# abdueltahir.com — Personal Portfolio

An award-winning interactive portfolio website featuring 3D shader gradients, scroll-triggered animations, and custom SVG project visualizations.

## ✨ Features

| Feature | Library | Description |
|---------|---------|-------------|
| Shader Gradient Background | Three.js (GLSL) | Custom fragment shader with animated aurora color mesh |
| Scroll Animations | GSAP ScrollTrigger | Pin, scrub, parallax, horizontal scroll, lightning bolt draw |
| Project Animations | Anime.js | 7 custom SVG animations representing each engineering project |
| Dark/Light Mode | CSS Custom Properties | Smooth 0.8s color morphing between themes |
| Interactive Orb | Vanilla JS | Draggable spring-physics gradient sphere |
| Liquid Text | SVG Filters | feTurbulence + feDisplacementMap for liquid morphing effect |
| Liquid Glass Cards | CSS | Backdrop-filter blur + animated gradient borders |
| Custom Cursor | Vanilla JS | Dot + ring with hover expansion |
| Card Tilt | Vanilla JS | 3D perspective rotation on mousemove |
| Magnetic Buttons | Vanilla JS | Elements follow cursor proximity |
| "I" → "!" Morph | GSAP | Letter transforms on scroll trigger |
| Lightning Bolt | GSAP SVG | Stroke dash animation on scroll |

## 🎨 Design Theme: "Aurora Borealis × Deep Ocean"

- Teal `#06d6a0` — Northern lights green
- Purple `#8b5cf6` — Cosmic violet
- Pink `#ec4899` — Aurora magenta
- Gold `#f59e0b` — Warm amber
- Cyan `#06b6d4` — Ocean depth

## 🚀 Deploy

### S3 Static Hosting (single file)
```bash
aws s3 cp index.html s3://abdueltahir.com/index.html --content-type text/html
```

### Local Development
```bash
npm install
npx serve src/
```

## 📁 Structure

```
src/
├── index.html              # Complete self-contained site
├── css/
│   ├── main.css            # Layout, typography, components
│   ├── animations.css      # Keyframes + animation classes
│   └── themes.css          # Dark/light mode CSS variables
└── js/
    ├── main.js             # Initialization + event listeners
    ├── cursor.js           # Custom cursor logic
    ├── theme-toggle.js     # Dark/light mode switching
    └── animations/
        ├── scroll-animations.js    # GSAP ScrollTrigger
        ├── academia-animations.js  # Anime.js SVG animations
        └── shader-background.js    # Three.js GLSL shader
```

## 🛠 Tech Stack

- **Three.js** — WebGL GLSL shader for animated gradient background
- **GSAP + ScrollTrigger** — Scroll-linked animations, pinning, scrub
- **Anime.js** — SVG path animations for project visualizations
- **Vanilla JS** — Spring physics, cursor, tilt, magnetic effects
- **CSS** — Custom properties, backdrop-filter, SVG filters

## 📋 Resources Used

- [ShaderGradient](https://github.com/ruucm/shadergradient) — GLSL gradient concepts
- [Liquid Glass JS](https://github.com/dashersw/liquid-glass-js) — Glass refraction effects
- [Liquid Logo](https://github.com/paper-design/liquid-logo) — SVG displacement text
- [GSAP](https://gsap.com) — Scroll animations + timeline
- [Anime.js](https://animejs.com) — SVG animations
- [Motion.dev](https://motion.dev) — Spring physics concepts
- [React Spring](https://react-spring.dev) — Interactive orb + theme toggle concepts

## 📄 License

MIT
