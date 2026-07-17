/**
 * hub.js – Main landing page animations:
 *   - Floating star particles on canvas
 *   - Mouse-attracted sparkles
 *   - Click ripple effect on bubbles
 *   - Prevent "soon" bubble navigation
 */

// ─── Canvas Setup ──────────────────────────────────────────────────────────────

const canvas = document.getElementById('hub-canvas');
const ctx    = canvas.getContext('2d');
let mouseX = -9999, mouseY = -9999;

function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

document.addEventListener('mousemove', e => { mouseX = e.clientX; mouseY = e.clientY; });
document.addEventListener('touchmove', e => {
    mouseX = e.touches[0].clientX;
    mouseY = e.touches[0].clientY;
}, { passive: true });

// ─── Star Particle Class ───────────────────────────────────────────────────────

const PALETTE = ['#c084fc', '#67e8f9', '#f9a8d4', '#a5f3fc', '#e879f9', '#818cf8'];

class Star {
    constructor(burst = false, bx, by) {
        if (burst) {
            this.x  = bx;
            this.y  = by;
            this.vx = (Math.random() - 0.5) * 6;
            this.vy = (Math.random() - 0.5) * 6 - 2;
            this.life    = 1;
            this.decay   = Math.random() * 0.025 + 0.02;
            this.size    = Math.random() * 4 + 2;
            this.burst   = true;
        } else {
            this.reset();
        }
        this.color   = PALETTE[Math.floor(Math.random() * PALETTE.length)];
        this.twinkleOffset = Math.random() * Math.PI * 2;
        this.twinkleSpeed  = Math.random() * 0.04 + 0.015;
        this.pulse = 0;
    }

    reset() {
        this.x    = Math.random() * canvas.width;
        this.y    = Math.random() * canvas.height;
        this.vx   = (Math.random() - 0.5) * 0.3;
        this.vy   = -(Math.random() * 0.4 + 0.1);
        this.size = Math.random() * 2.5 + 0.8;
        this.life = 1;
        this.decay = Math.random() * 0.002 + 0.001;
        this.burst = false;
    }

    update() {
        // Mouse attraction for ambient stars
        if (!this.burst) {
            const dx   = mouseX - this.x;
            const dy   = mouseY - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 150 && dist > 1) {
                this.vx += (dx / dist) * 0.04;
                this.vy += (dy / dist) * 0.04;
            }
        }

        this.vx *= 0.97;
        this.vy *= 0.97;
        this.x  += this.vx;
        this.y  += this.vy;
        this.pulse += this.twinkleSpeed;
        this.life  -= this.decay;
    }

    draw() {
        const alpha   = Math.max(0, this.life) * (0.6 + 0.4 * Math.sin(this.pulse + this.twinkleOffset));
        const sizeNow = this.size * (0.8 + 0.2 * Math.sin(this.pulse));

        ctx.save();
        ctx.globalAlpha  = alpha;
        ctx.shadowColor  = this.color;
        ctx.shadowBlur   = sizeNow * 6;
        ctx.fillStyle    = this.color;

        // Draw a 4-pointed sparkle for variety
        if (this.size > 1.8) {
            drawSparkle(ctx, this.x, this.y, sizeNow);
        } else {
            ctx.beginPath();
            ctx.arc(this.x, this.y, sizeNow, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

function drawSparkle(ctx, cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        const len   = i % 2 === 0 ? r : r * 0.38;
        const x     = cx + len * Math.cos(angle);
        const y     = cy + len * Math.sin(angle);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
}

// ─── Particle Pool ─────────────────────────────────────────────────────────────

const POOL_SIZE = 80;
let stars = Array.from({ length: POOL_SIZE }, () => new Star());

function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i];
        s.update();
        s.draw();

        if (s.life <= 0) {
            if (s.burst) {
                stars.splice(i, 1); // remove burst particles
            } else {
                s.reset();          // recycle ambient stars
                s.x = Math.random() * canvas.width;
                s.y = canvas.height + 10;
                s.color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
            }
        }
    }

    // Keep pool size stable
    while (stars.filter(s => !s.burst).length < POOL_SIZE) {
        const s = new Star();
        s.x = Math.random() * canvas.width;
        s.y = Math.random() * canvas.height;
        stars.push(s);
    }

    requestAnimationFrame(animate);
}

animate();

// ─── Bubble click ripple & burst ───────────────────────────────────────────────

document.querySelectorAll('.bubble:not(.bubble-soon)').forEach(bubble => {
    bubble.addEventListener('click', (e) => {
        // Burst of stars from click position
        const rect = bubble.getBoundingClientRect();
        const cx   = rect.left + rect.width  / 2;
        const cy   = rect.top  + rect.height / 2;
        for (let i = 0; i < 20; i++) {
            stars.push(new Star(true, cx, cy));
        }
    });
});

// Block "coming soon" bubbles from navigating
document.querySelectorAll('.bubble-soon').forEach(bubble => {
    bubble.addEventListener('click', (e) => {
        e.preventDefault();
        // Wobble animation feedback
        bubble.style.animation = 'none';
        bubble.style.transform = 'scale(0.94)';
        setTimeout(() => {
            bubble.style.transform = '';
            bubble.style.animation = '';
        }, 200);
    });
});

// ─── Cursor glow trail ─────────────────────────────────────────────────────────

let lastTrailX = -9999, lastTrailY = -9999;
document.addEventListener('mousemove', (e) => {
    const dx = e.clientX - lastTrailX;
    const dy = e.clientY - lastTrailY;
    if (Math.sqrt(dx * dx + dy * dy) > 30) {
        stars.push(new Star(true, e.clientX, e.clientY));
        lastTrailX = e.clientX;
        lastTrailY = e.clientY;
    }
});

const bubbles = document.querySelectorAll(".bubble");

bubbles.forEach((bubble, index) => {
    const slideDelay = index * 0.4;
    const floatDelay = 0.15 + index * 0.1;

    bubble.style.animationDelay = `${slideDelay}s, ${floatDelay}s`;
});