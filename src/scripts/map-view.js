// Zoom and pan for the map. Without this script the map is shown whole and
// the marker links still work.

const MAX_ZOOM = 10;
const SLOP = 4;

for (const frame of document.querySelectorAll('.map-frame')) {
  const layer = frame.querySelector('.map-layer');
  const controls = frame.querySelector('.map-controls');
  let zoom = 1;
  let tx = 0;
  let ty = 0;

  const apply = () => {
    const { width, height } = frame.getBoundingClientRect();
    zoom = Math.min(MAX_ZOOM, Math.max(1, zoom));
    // The map always covers the frame.
    tx = Math.min(0, Math.max(width * (1 - zoom), tx));
    ty = Math.min(0, Math.max(height * (1 - zoom), ty));
    layer.style.transform = `translate(${tx}px, ${ty}px) scale(${zoom})`;
    layer.style.setProperty('--z', zoom);
  };

  /** Zoom by a factor, keeping the point (px, py) of the frame in place. */
  const zoomAt = (factor, px, py) => {
    const next = Math.min(MAX_ZOOM, Math.max(1, zoom * factor));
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
    } else zoomAt(action === 'in' ? 1.6 : 1 / 1.6, width / 2, height / 2);
  });

  window.addEventListener('resize', apply);
}
