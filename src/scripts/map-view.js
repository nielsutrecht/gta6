// Zoom and pan for the map, and the finer tiles for the part in view. Without
// this script the map is shown whole and the marker links still work.

import {
  HEIGHT,
  LEVELS,
  MAX_LEVEL,
  TILE_SIZE,
  WIDTH,
  metresPerPixel,
  tileCorner,
  tilePath,
  tileSpan,
} from '../lib/map-tiles.mjs';

/** The finest the map is shown, in screen pixels per metre. */
const MAX_SCALE = 2;
/** The page itself holds the tiles of this level. */
const BASE_LEVEL = 1;
const SLOP = 4;

/** Shows the tiles in view, at the level that suits the zoom. */
function tileView(frame) {
  const container = frame.querySelector('.map-tiles');
  /** Level number -> { element, tiles }, with tiles as "x,y" -> image. */
  const levels = new Map();
  let view;
  let timer;

  const position = (z) => {
    const scale = view.scale * metresPerPixel(z);
    levels.get(z).element.style.transform = `translate(${view.tx}px, ${view.ty}px) scale(${scale})`;
  };

  /** Drop the other levels once every tile of this one has arrived. */
  const settle = (z) => {
    if (z !== view.level) return;
    if (z > BASE_LEVEL && [...levels.get(z).tiles.values()].some((image) => !image.complete)) return;
    for (const [other, { element }] of levels) {
      if (other === z) continue;
      element.remove();
      levels.delete(other);
    }
  };

  const load = () => {
    timer = undefined;
    const z = view.level;
    if (z <= BASE_LEVEL) return settle(z);
    if (!levels.has(z)) {
      const element = document.createElement('div');
      element.className = 'map-level';
      container.append(element);
      levels.set(z, { element, tiles: new Map() });
      position(z);
    }
    const { element, tiles } = levels.get(z);

    // The tiles in view and one around them, as far as they exist.
    const span = tileSpan(z);
    const [left, top] = tileCorner(z, 0, 0);
    const { x0, x1, y0, y1 } = LEVELS[z];
    const column = (px) => Math.floor(((px - view.tx) / view.scale - left) / span);
    const row = (px) => Math.floor(((px - view.ty) / view.scale - top) / span);
    const fromX = Math.max(x0, column(0) - 1);
    const toX = Math.min(x1, column(view.width) + 1);
    const fromY = Math.max(y0, row(0) - 1);
    const toY = Math.min(y1, row(view.height) + 1);

    for (const [key, image] of tiles) {
      const [x, y] = key.split(',').map(Number);
      if (x >= fromX && x <= toX && y >= fromY && y <= toY) continue;
      image.remove();
      tiles.delete(key);
    }
    for (let y = fromY; y <= toY; y++) {
      for (let x = fromX; x <= toX; x++) {
        const key = `${x},${y}`;
        if (tiles.has(key)) continue;
        const image = new Image(TILE_SIZE, TILE_SIZE);
        const [cornerX, cornerY] = tileCorner(z, x, y);
        image.alt = '';
        image.style.left = `${cornerX / metresPerPixel(z)}px`;
        image.style.top = `${cornerY / metresPerPixel(z)}px`;
        image.onload = () => settle(z);
        image.onerror = () => {
          // The coarse tile below stays visible.
          image.remove();
          settle(z);
        };
        image.src = `${frame.dataset.tiles}/${tilePath(z, x, y)}`;
        tiles.set(key, image);
        element.append(image);
      }
    }
    settle(z);
  };

  return ({ scale, tx, ty, width, height }) => {
    // The first level with a tile pixel for every pixel of the screen.
    const wanted = Math.ceil(Math.log2(scale * devicePixelRatio * metresPerPixel(0)));
    const level = Math.min(MAX_LEVEL, Math.max(0, wanted));
    view = { scale, tx, ty, width, height, level };
    for (const z of levels.keys()) position(z);
    timer ??= setTimeout(load, 100);
  };
}

for (const frame of document.querySelectorAll('.map-frame')) {
  const layer = frame.querySelector('.map-layer');
  const base = frame.querySelector('.map-base');
  const controls = frame.querySelector('.map-controls');
  const showTiles = tileView(frame);
  let zoom = 1;
  let tx = 0;
  let ty = 0;

  /** Pixels per metre at zoom 1, where the whole map just fits the frame. */
  const fit = () => {
    const { width, height } = frame.getBoundingClientRect();
    return Math.min(width / WIDTH, height / HEIGHT);
  };
  const clampZoom = (value) => Math.min(MAX_SCALE / fit(), Math.max(1, value));

  /** Keep the map over the whole frame, or centred where it is smaller. */
  const clampOffset = (offset, size, frameSize) =>
    size <= frameSize ? (frameSize - size) / 2 : Math.min(0, Math.max(frameSize - size, offset));

  const apply = () => {
    const { width, height } = frame.getBoundingClientRect();
    zoom = clampZoom(zoom);
    const scale = fit() * zoom;
    tx = clampOffset(tx, WIDTH * scale, width);
    ty = clampOffset(ty, HEIGHT * scale, height);
    // Resized, not scaled: browsers round positions to whole pixels before
    // scaling, which would put markers metres away from their building.
    for (const element of [base, layer]) {
      element.style.margin = '0';
      element.style.width = `${WIDTH * scale}px`;
      element.style.transform = `translate(${tx}px, ${ty}px)`;
    }
    showTiles({ scale, tx, ty, width, height });
  };

  /** Zoom by a factor, keeping the point (px, py) of the frame in place. */
  const zoomAt = (factor, px, py) => {
    const next = clampZoom(zoom * factor);
    tx = px - ((px - tx) * next) / zoom;
    ty = py - ((py - ty) * next) / zoom;
    zoom = next;
    apply();
  };

  const local = (event) => {
    const box = frame.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };

  frame.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      zoomAt(Math.exp(-event.deltaY * 0.0022), ...local(event));
    },
    { passive: false },
  );

  const pointers = new Map();
  let moved = false;
  let pinch = 0;

  frame.addEventListener('pointerdown', (event) => {
    if (event.target.closest('.map-controls')) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, x0: event.clientX, y0: event.clientY });
    if (pointers.size === 1) moved = false;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });

  frame.addEventListener('pointermove', (event) => {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    pointer.x = event.clientX;
    pointer.y = event.clientY;

    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const box = frame.getBoundingClientRect();
      if (pinch) zoomAt(distance / pinch, (a.x + b.x) / 2 - box.left, (a.y + b.y) / 2 - box.top);
      pinch = distance;
      moved = true;
      return;
    }
    if (!moved && Math.hypot(event.clientX - pointer.x0, event.clientY - pointer.y0) < SLOP) return;
    if (!moved) {
      moved = true;
      frame.classList.add('is-dragging');
      // From here on the drag belongs to the map, also when it started on a marker.
      frame.setPointerCapture(event.pointerId);
    }
    tx += dx;
    ty += dy;
    apply();
  });

  const release = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = 0;
    if (!pointers.size) frame.classList.remove('is-dragging');
  };
  frame.addEventListener('pointerup', release);
  frame.addEventListener('pointercancel', release);

  // A drag that started on a marker must not follow its link.
  frame.addEventListener(
    'click',
    (event) => {
      if (moved) {
        event.preventDefault();
        event.stopPropagation();
        moved = false;
      }
    },
    true,
  );
  for (const marker of frame.querySelectorAll('.map-marker')) marker.draggable = false;

  controls.hidden = false;
  controls.addEventListener('click', (event) => {
    const action = event.target.closest('button')?.dataset.zoom;
    if (!action) return;
    const { width, height } = frame.getBoundingClientRect();
    if (action === 'reset') {
      zoom = 1;
      tx = ty = 0;
      apply();
    } else zoomAt(action === 'in' ? 2 : 1 / 2, width / 2, height / 2);
  });

  window.addEventListener('resize', apply);
  apply();
}
