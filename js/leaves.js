/**
 * Farhan Parts - Autumn Leaves Falling Animation
 */
(function() {
  const canvas = document.createElement('canvas');
  canvas.id = 'leaves-canvas';
  canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999;opacity:0.7';
  if (document.body) {
    document.body.appendChild(canvas);
  } else {
    document.addEventListener('DOMContentLoaded', () => document.body.appendChild(canvas), { once: true });
  }
  
  const ctx = canvas.getContext('2d');
  let W, H;
  const leaves = [];
  const LEAF_COUNT = 35;
  
  const COLORS = ['#f59e0b','#ef4444','#dc2626','#b45309','#92400e','#78350f','#ca8a04','#ea580c'];
  const SHAPES = ['🍂','🍁','🌿','✨'];
  
  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);
  
  class Leaf {
    constructor() { this.reset(true); }
    reset(init) {
      this.x = Math.random() * W + 50;
      this.y = init ? Math.random() * -H : -20;
      this.size = 12 + Math.random() * 18;
      this.speed = 0.5 + Math.random() * 1.5;
      this.wind = (Math.random() - 0.5) * 1.5;
      this.sway = Math.random() * Math.PI * 2;
      this.swaySpeed = 0.01 + Math.random() * 0.02;
      this.rotation = Math.random() * 360;
      this.rotSpeed = (Math.random() - 0.5) * 2;
      this.opacity = 0.4 + Math.random() * 0.5;
      this.shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
    }
    update() {
      this.y += this.speed;
      this.sway += this.swaySpeed;
      this.x += this.wind + Math.sin(this.sway) * 0.8;
      this.rotation += this.rotSpeed;
      if (this.y > H + 20) this.reset(false);
      if (this.x < -20 || this.x > W + 20) this.reset(false);
    }
    draw() {
      ctx.save();
      ctx.globalAlpha = this.opacity;
      ctx.translate(this.x, this.y);
      ctx.rotate((this.rotation * Math.PI) / 180);
      ctx.font = `${this.size}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.shape, 0, 0);
      ctx.restore();
    }
  }
  
  for (let i = 0; i < LEAF_COUNT; i++) leaves.push(new Leaf());
  
  function animate() {
    ctx.clearRect(0, 0, W, H);
    for (const l of leaves) { l.update(); l.draw(); }
    requestAnimationFrame(animate);
  }
  animate();
})();