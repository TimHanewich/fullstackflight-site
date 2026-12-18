// Reuse one grain texture, sampling a different patch for each analog video update.
export function startAnalogVideo() {
  const toggle = document.querySelector('#analog-enabled');
  const feed = document.querySelector('#video-noise');
  const cockpit = feed.closest('.cockpit');
  const ctx = feed.getContext('2d');
  const { width, height } = feed;
  const grain = document.createElement('canvas');
  grain.width = width + 256;
  grain.height = height + 128;
  const source = grain.getContext('2d');
  const image = source.createImageData(grain.width, grain.height);
  for (let i = 0; i < image.data.length; i += 4) {
    const shade = Math.random() * 255;
    image.data[i] = image.data[i + 1] = image.data[i + 2] = shade;
    image.data[i + 3] = 255;
  }
  source.putImageData(image, 0, 0);

  // Keep the overlay independent of the flight physics and full-resolution WebGL canvas.
  let timer;
  function draw() {
    const x = Math.floor(Math.random() * 256);
    const y = Math.floor(Math.random() * 128);
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = 0.045;
    ctx.drawImage(grain, x, y, width, height, 0, 0, width, height);

    // Mix brief vertical dropouts with the existing horizontal interference.
    if (Math.random() < 0.015) {
      const column = Math.floor(Math.random() * (width - 6));
      const heightPx = Math.floor(height * (0.25 + Math.random() * 0.6));
      const top = Math.floor(Math.random() * (height - heightPx));
      ctx.globalAlpha = 0.34;
      ctx.drawImage(grain, x, y, 1, heightPx, column, top, 1, heightPx);
      ctx.globalAlpha = 0.15;
      ctx.drawImage(grain, x + 4, y, 2, heightPx, column + 4, top, 2, heightPx);
    } else if (Math.random() < 0.028) {
      const row = Math.floor(Math.random() * (height - 8));
      const length = Math.floor(width * (0.15 + Math.random() * 0.55));
      const left = Math.floor(Math.random() * (width - length));
      ctx.globalAlpha = 0.32;
      ctx.drawImage(grain, x, y, length, 1, left, row, length, 1);
      ctx.globalAlpha = 0.14;
      ctx.drawImage(grain, x, y + 5, length, 2, left + 12, row + 4, length, 2);
    }
  }
  function sync() {
    clearInterval(timer);
    if (!toggle.checked || document.hidden || !cockpit.classList.contains('fpv')) {
      ctx.clearRect(0, 0, width, height);
      return;
    }
    draw();
    timer = setInterval(draw, 60);
  }
  new MutationObserver(sync).observe(cockpit, { attributes: true, attributeFilter: ['class'] });
  toggle.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  sync();
}
