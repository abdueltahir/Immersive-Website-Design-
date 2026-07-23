import * as THREE from 'three';

export function initShaderBackground() {
    const canvas = document.getElementById('shader-canvas');
    if (!canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const vertexShader = \`
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position, 1.0); }
    \`;

    const fragmentShader = \`
        uniform float uTime;
        uniform vec2 uResolution;
        varying vec2 vUv;

        vec3 palette(float t) {
            vec3 a = vec3(0.024, 0.839, 0.627);
            vec3 b = vec3(0.545, 0.361, 0.965);
            vec3 c = vec3(0.925, 0.282, 0.600);
            vec3 d = vec3(0.024, 0.714, 0.831);
            return a + b * cos(6.28318 * (c * t + d));
        }

        void main() {
            vec2 uv = vUv;
            float t = uTime * 0.15;
            vec2 p = uv * 2.0 - 1.0;
            p.x *= uResolution.x / uResolution.y;
            float d = length(p);
            float angle = atan(p.y, p.x);
            float wave1 = sin(d * 3.0 - t * 2.0 + angle) * 0.5 + 0.5;
            float wave2 = sin(d * 5.0 + t * 1.5 - angle * 2.0) * 0.5 + 0.5;
            float wave3 = sin(p.x * 4.0 + t + p.y * 3.0) * 0.5 + 0.5;
            float combined = wave1 * 0.4 + wave2 * 0.35 + wave3 * 0.25;
            vec3 color = palette(combined + t * 0.1);
            color *= 0.3;
            color += vec3(0.02, 0.02, 0.04);
            gl_FragColor = vec4(color, 0.6);
        }
    \`;

    const uniforms = { uTime: { value: 0 }, uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) } };
    const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true });
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

    function animate() {
        uniforms.uTime.value += 0.016;
        renderer.render(scene, camera);
        requestAnimationFrame(animate);
    }
    animate();

    window.addEventListener('resize', () => {
        renderer.setSize(window.innerWidth, window.innerHeight);
        uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
    });
}
