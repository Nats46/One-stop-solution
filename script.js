/**
 * Cheerful Background – script.js
 * Handles interactive particles, theme switching, speed, and copy-CSS feature.
 */

// ─── Canvas Particle System ────────────────────────────────────────────────────

const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');

let particles = [];
let mouseX = -9999;
let mouseY = -9999;
let particlesEnabled = true;
let targetCount = 50;
let animationId;
let speedMultiplier = 1;

// Resize canvas to fill the screen
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Track mouse position
document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

// Touch support
document.addEventListener('touchmove', (e) => {
    mouseX = e.touches[0].clientX;
    mouseY = e.touches[0].clientY;
}, { passive: true });

// Get the current theme accent color from CSS variables
function getAccentColor() {
    const style = getComputedStyle(document.documentElement);
    const raw = style.getPropertyValue('--theme-accent').trim();
    return raw || '#ff7b54';
}

// Parse a hex color into rgba components
function hexToRgba(hex, alpha = 1) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
    if (!result) return `rgba(200, 200, 255, ${alpha})`;
    const r = parseInt(result[1], 16);
    const g = parseInt(result[2], 16);
    const b = parseInt(result[3], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

class Particle {
    constructor() {
        this.reset();
    }

    reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 5 + 2;
        this.baseSize = this.size;
        this.vx = (Math.random() - 0.5) * 0.6;
        this.vy = (Math.random() - 0.5) * 0.6 - 0.3; // slight upward drift
        this.alpha = Math.random() * 0.5 + 0.2;
        this.targetAlpha = this.alpha;
        this.color = getAccentColor();
        this.pulse = 0;
        this.pulseSpeed = Math.random() * 0.04 + 0.02;
        this.twinkle = Math.random() < 0.4; // some particles twinkle
        this.shape = Math.random() < 0.5 ? 'circle' : 'star';
    }

    update() {
        const speed = speedMultiplier;

        // Mouse repulsion
        const dx = this.x - mouseX;
        const dy = this.y - mouseY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const repelRadius = 100;

        if (dist < repelRadius) {
            const force = (repelRadius - dist) / repelRadius;
            this.vx += (dx / dist) * force * 0.8;
            this.vy += (dy / dist) * force * 0.8;
        }

        // Apply velocity with speed multiplier
        this.x += this.vx * speed;
        this.y += this.vy * speed;

        // Dampen velocity for smooth floating feel
        this.vx *= 0.97;
        this.vy *= 0.97;

        // Subtle upward drift
        this.vy -= 0.004 * speed;

        // Pulse size animation
        this.pulse += this.pulseSpeed * speed;
        this.size = this.baseSize + Math.sin(this.pulse) * 1.2;

        // Twinkle alpha
        if (this.twinkle) {
            this.alpha = this.targetAlpha + Math.sin(this.pulse * 1.5) * 0.15;
            this.alpha = Math.max(0.05, Math.min(0.85, this.alpha));
        }

        // Wrap or reset when off-screen
        const margin = 30;
        if (this.x < -margin || this.x > canvas.width + margin ||
            this.y < -margin || this.y > canvas.height + margin) {
            // Re-enter from a random edge
            const edge = Math.floor(Math.random() * 4);
            if (edge === 0) { this.x = Math.random() * canvas.width; this.y = canvas.height + margin; }
            else if (edge === 1) { this.x = Math.random() * canvas.width; this.y = -margin; }
            else if (edge === 2) { this.x = -margin; this.y = Math.random() * canvas.height; }
            else { this.x = canvas.width + margin; this.y = Math.random() * canvas.height; }
            this.vx = (Math.random() - 0.5) * 0.6;
            this.vy = (Math.random() - 0.5) * 0.6;
            this.color = getAccentColor();
        }
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = hexToRgba(this.color, this.alpha);

        if (this.shape === 'star') {
            drawStar(ctx, this.x, this.y, this.size * 0.5, this.size, 4);
        } else {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

// Draw a 4-point star
function drawStar(ctx, cx, cy, innerR, outerR, points) {
    let angle = -Math.PI / 2;
    const step = Math.PI / points;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        ctx.lineTo(cx + r * Math.cos(angle), cy + r * Math.sin(angle));
        angle += step;
    }
    ctx.closePath();
    ctx.fill();
}

// Initialize particle pool
function initParticles() {
    particles = [];
    for (let i = 0; i < targetCount; i++) {
        particles.push(new Particle());
    }
}

// Gradually adjust particle count to target
function adjustParticleCount() {
    if (particles.length < targetCount) {
        particles.push(new Particle());
    } else if (particles.length > targetCount) {
        particles.splice(0, 1);
    }
}

// Main animation loop
function animate() {
    if (!particlesEnabled) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        animationId = requestAnimationFrame(animate);
        return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    adjustParticleCount();

    for (const p of particles) {
        p.update();
        p.draw();
    }

    animationId = requestAnimationFrame(animate);
}

initParticles();
animate();


// ─── Theme Switching ────────────────────────────────────────────────────────────

const moodBtns = document.querySelectorAll('.mood-btn');
let currentTheme = 'sunny-rise';

moodBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const theme = btn.dataset.theme;
        currentTheme = theme;

        // Update HTML attribute
        document.documentElement.setAttribute('data-theme', theme);

        // Update active button state
        moodBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Refresh particle colors to match new theme
        setTimeout(() => {
            const newColor = getAccentColor();
            particles.forEach(p => { p.color = newColor; });
        }, 100);
    });
});


// ─── Particle Toggle ────────────────────────────────────────────────────────────

const particleToggle = document.getElementById('particle-toggle');
particleToggle.addEventListener('change', (e) => {
    particlesEnabled = e.target.checked;
    if (!particlesEnabled) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
});


// ─── Speed Control ─────────────────────────────────────────────────────────────

const speedSlider = document.getElementById('speed-slider');
speedSlider.addEventListener('input', (e) => {
    speedMultiplier = parseFloat(e.target.value);

    // Also adjust blob animation speed via CSS custom property on all blob elements
    const blobs = document.querySelectorAll('.blob');
    blobs.forEach(blob => {
        const baseStyle = getComputedStyle(blob);
        const currentDuration = parseFloat(baseStyle.animationDuration);
        // We'll let CSS handle it with a custom property instead
    });
    document.documentElement.style.setProperty('--blob-speed', speedMultiplier);
    // Re-set CSS animation durations proportionally
    const baseDurations = [20, 28, 24];
    blobs.forEach((blob, i) => {
        const newDuration = baseDurations[i] / speedMultiplier;
        blob.style.animationDuration = `${newDuration}s`;
    });
});


// ─── Density Control ───────────────────────────────────────────────────────────

const densitySlider = document.getElementById('density-slider');
densitySlider.addEventListener('input', (e) => {
    targetCount = parseInt(e.target.value);
});


// ─── Copy CSS ──────────────────────────────────────────────────────────────────

const copyBtn = document.getElementById('copy-css-btn');
const toastMsg = document.getElementById('toast-msg');

function buildCSSOutput() {
    const themeMap = {
        'sunny-rise':    { start: '#ffe8d6', end: '#ffb5a7', b1: '#ffe5ec', b2: '#ffb5a7', b3: '#fcd5ce' },
        'candy-dream':   { start: '#eae4f2', end: '#f5ccf6', b1: '#c0fdff', b2: '#f3c6f1', b3: '#ffd6e0' },
        'spring-meadow': { start: '#e8f5e9', end: '#c8e6c9', b1: '#e0f2f1', b2: '#fff9c4', b3: '#a5d6a7' },
        'cosmic-wonder': { start: '#0f0c1b', end: '#201a30', b1: '#4a148c', b2: '#311b92', b3: '#880e4f' },
    };
    const t = themeMap[currentTheme] || themeMap['sunny-rise'];
    return `/* Cheerful Background – Theme: ${currentTheme} */
body {
  background: linear-gradient(135deg, ${t.start}, ${t.end});
  min-height: 100vh;
  overflow: hidden;
  position: relative;
}

/* Add this markup: <div class="bg-blobs"><div class="blob blob-1"></div><div class="blob blob-2"></div><div class="blob blob-3"></div></div> */
.bg-blobs { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.blob { position: absolute; border-radius: 50%; filter: blur(80px); opacity: 0.65; mix-blend-mode: multiply; animation: float-blob 25s infinite alternate ease-in-out; }
.blob-1 { width: 500px; height: 500px; background-color: ${t.b1}; top: -10%; left: -10%; animation-duration: 20s; }
.blob-2 { width: 600px; height: 600px; background-color: ${t.b2}; bottom: -15%; right: -10%; animation-duration: 28s; animation-delay: -5s; }
.blob-3 { width: 450px; height: 450px; background-color: ${t.b3}; top: 40%; left: 50%; animation-duration: 24s; animation-delay: -10s; }

@keyframes float-blob {
  0%   { transform: translate(0, 0) scale(1) rotate(0deg); }
  33%  { transform: translate(60px, -40px) scale(1.1) rotate(120deg); }
  66%  { transform: translate(-40px, 50px) scale(0.95) rotate(240deg); }
  100% { transform: translate(0, 0) scale(1) rotate(360deg); }
}`;
}

function showToast(message) {
    toastMsg.textContent = message;
    toastMsg.classList.add('show');
    setTimeout(() => toastMsg.classList.remove('show'), 2500);
}

copyBtn.addEventListener('click', async () => {
    const css = buildCSSOutput();
    try {
        await navigator.clipboard.writeText(css);
        showToast('✅ CSS copied to clipboard!');
    } catch (err) {
        // Fallback for non-secure contexts
        const el = document.createElement('textarea');
        el.value = css;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        showToast('✅ CSS copied!');
    }
});


// ─── Cursor burst on click ─────────────────────────────────────────────────────

document.addEventListener('click', (e) => {
    // Emit a burst of particles at click position
    if (!particlesEnabled) return;
    const accent = getAccentColor();
    for (let i = 0; i < 12; i++) {
        const p = new Particle();
        p.x = e.clientX;
        p.y = e.clientY;
        p.vx = (Math.random() - 0.5) * 5;
        p.vy = (Math.random() - 0.5) * 5 - 2;
        p.size = Math.random() * 5 + 3;
        p.baseSize = p.size;
        p.alpha = 0.8;
        p.color = accent;
        particles.push(p);
    }
    // Keep pool under control
    if (particles.length > targetCount + 100) {
        particles.splice(0, 12);
    }
});
