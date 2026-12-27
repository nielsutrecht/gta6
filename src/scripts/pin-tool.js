// Dev-only pin tool for floor plans. Loaded by FloorPlan.astro under `astro dev`.
//
// Click the plan to drop a numbered pending pin, optionally with a short text.
// Drag a pin to move it. Drag an annotation marker to record a pending move.
// Click an annotation marker to add a note to it, such as what a possible door is.
// Everything is stored through /__pins/<category>/<slug> in
// locations/<category>/<slug>.pins.json; the note itself is never written here.

import './pin-tool.css';

const CLICK_SLOP = 4; // pixels of movement that still count as a click

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setup(plan) {
  const config = JSON.parse(plan.dataset.pins);
  const { id, width, height, annotations } = config;
  // Not under the base path: the dev endpoint sits in front of the site's routing.
  const endpoint = `/__pins/${id}`;
  const frame = plan.querySelector('.plan-frame');
  const markers = [...frame.querySelectorAll('.plan-marker')];
  const pending = plan.appendChild(el('div', 'plan-pending'));

  // Tall plans are drawn narrow; a larger plan makes pins easier to place.
  const LARGE = 'pin-tool-large';
  plan.classList.toggle('is-large', localStorage.getItem(LARGE) === '1');

  let state = { pins: [], moves: [], notes: [] };
  let error = '';
  let popover = null; // { node, close }
  let drag = null;

  const place = (node, [x, y]) => {
    node.style.left = `${((x / width) * 100).toFixed(2)}%`;
    node.style.top = `${((y / height) * 100).toFixed(2)}%`;
  };
  const toPlan = (event) => {
    const box = frame.getBoundingClientRect();
    const clamp = (value, max) => Math.min(max, Math.max(0, Math.round(value)));
    return [
      clamp(((event.clientX - box.left) / box.width) * width, width),
      clamp(((event.clientY - box.top) / box.height) * height, height),
    ];
  };
  const isStale = (move) => annotations[move.n - 1]?.label !== move.label;
  const moveOf = (n) => state.moves.find((move) => move.n === n && !isStale(move));
  const noteOf = (n) => state.notes.find((note) => note.n === n && !isStale(note));

  // Saves run one after another, so a slow write cannot overtake a newer one.
  let queue = Promise.resolve();
  function save() {
    const body = JSON.stringify(state);
    queue = queue
      .then(() =>
        fetch(endpoint, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body }),
      )
      .then((response) => {
        error = response.ok ? '' : `Pins not saved (${response.status}).`;
      })
      .catch(() => {
        error = 'Pins not saved: the dev server did not answer.';
      })
      .then(renderList);
  }

  function render() {
    frame.querySelectorAll('.plan-pin').forEach((node) => node.remove());
    for (const pin of state.pins) {
      const node = el('span', 'plan-marker plan-pin', String(pin.n));
      node.dataset.pin = String(pin.n);
      if (pin.text) node.title = pin.text;
      place(node, pin.at);
      frame.appendChild(node);
    }
    markers.forEach((node, index) => {
      const move = moveOf(index + 1);
      const note = noteOf(index + 1);
      node.classList.toggle('is-moved', Boolean(move));
      node.classList.toggle('has-note', Boolean(note));
      node.title = note ? note.text : '';
      place(node, move ? move.at : annotations[index].at);
    });
    renderList();
  }

  function renderList() {
    const hint = el('p', 'hint', 'Click the plan to add a pin. Click a marker to add a note to it. Drag a pin or a marker to move it. ');
    const size = hint.appendChild(
      el('button', '', plan.classList.contains('is-large') ? 'Normal size' : 'Enlarge plan'),
    );
    size.type = 'button';
    size.addEventListener('click', () => {
      closePopover();
      const large = plan.classList.toggle('is-large');
      localStorage.setItem(LARGE, large ? '1' : '0');
      renderList();
    });
    pending.replaceChildren(hint);
    if (error) pending.appendChild(el('p', 'error', error));
    if (!state.pins.length && !state.moves.length && !state.notes.length) return;

    const list = pending.appendChild(el('ul'));
    const row = (n, text, at, stale) => {
      const item = list.appendChild(el('li', stale ? 'stale' : ''));
      item.append(el('span', 'n', String(n)), text);
      if (at) item.append(' ', el('span', 'where', `[${at.join(', ')}]`));
    };
    for (const pin of state.pins) row(pin.n, pin.text || 'Pending pin, no text', pin.at);
    for (const move of state.moves) {
      const stale = isStale(move);
      row(
        move.n,
        stale ? `Stale move of "${move.label}": the note changed` : `Move "${move.label}" to`,
        move.at,
        stale,
      );
    }
    for (const note of state.notes) {
      const stale = isStale(note);
      const about = stale ? `Stale note on "${note.label}" (the note changed)` : `"${note.label}"`;
      row(note.n, `${about}: ${note.text}`, null, stale);
    }
  }

  function closePopover(keep = true) {
    if (!popover) return;
    const { close } = popover;
    popover = null;
    close(keep);
  }

  // A small box anchored under a point on the plan.
  function openPopover(at, build) {
    closePopover();
    const node = el('div', 'pin-pop');
    place(node, at);
    // Keep the box on the plan's side of the page edge.
    const shift = at[0] < width / 3 ? '-10%' : at[0] > (2 * width) / 3 ? '-90%' : '-50%';
    node.style.transform = `translate(${shift}, 1rem)`;
    const close = build(node);
    frame.appendChild(node);
    popover = {
      node,
      close: (keep) => {
        close?.(keep);
        node.remove();
      },
    };
    node.querySelector('input, button')?.focus();
  }

  function editPin(pin) {
    openPopover(pin.at, (node) => {
      const input = node.appendChild(el('input'));
      input.type = 'text';
      input.maxLength = 500;
      input.placeholder = `What is pin ${pin.n}? (optional)`;
      input.value = pin.text ?? '';
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') closePopover(true);
        if (event.key === 'Escape') closePopover(false);
      });
      const remove = node.appendChild(el('button', '', 'Remove'));
      remove.type = 'button';
      remove.addEventListener('click', () => {
        state.pins = state.pins.filter((other) => other !== pin);
        closePopover(false);
        save();
        render();
      });
      // On close, keep what was typed unless the edit was cancelled.
      return (keep) => {
        const text = input.value.trim();
        if (!keep || !state.pins.includes(pin) || text === (pin.text ?? '')) return;
        if (text) pin.text = text;
        else delete pin.text;
        save();
        render();
      };
    });
  }

  // An annotation marker: a note on what it is, and undo when it was dragged.
  function editMarker(n) {
    const { label, at } = annotations[n - 1];
    const move = moveOf(n);
    openPopover(move ? move.at : at, (node) => {
      const input = node.appendChild(el('input'));
      input.type = 'text';
      input.maxLength = 500;
      input.placeholder = `Note on ${n}: what is it?`;
      input.value = noteOf(n)?.text ?? '';
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') closePopover(true);
        if (event.key === 'Escape') closePopover(false);
      });
      if (move) {
        const undo = node.appendChild(el('button', '', 'Undo move'));
        undo.type = 'button';
        undo.addEventListener('click', () => {
          closePopover(true);
          state.moves = state.moves.filter((other) => other !== move);
          save();
          render();
        });
      }
      return (keep) => {
        const text = input.value.trim();
        if (!keep || text === (noteOf(n)?.text ?? '')) return;
        // Replaces any earlier note on this number, stale ones included.
        state.notes = state.notes.filter((note) => note.n !== n);
        if (text) state.notes.push({ n, label, text });
        save();
        render();
      };
    });
  }

  frame.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.target.closest('.pin-pop')) return;
    const node = event.target.closest('.plan-marker');
    drag = { node, x: event.clientX, y: event.clientY, moved: false, hadPopover: Boolean(popover) };
    closePopover();
    frame.setPointerCapture(event.pointerId);
    event.preventDefault();
  });

  frame.addEventListener('pointermove', (event) => {
    if (!drag?.node) return;
    if (!drag.moved) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) <= CLICK_SLOP) return;
      drag.moved = true;
      drag.node.classList.add('is-dragging');
    }
    place(drag.node, toPlan(event));
  });

  frame.addEventListener('pointerup', (event) => {
    if (!drag) return;
    const { node, moved } = drag;
    drag = null;
    node?.classList.remove('is-dragging');
    const at = toPlan(event);

    if (!node) {
      // Click on the empty plan: a new pin, numbered after everything else.
      const n = Math.max(annotations.length, ...state.pins.map((pin) => pin.n)) + 1;
      const pin = { n, at };
      state.pins.push(pin);
      save();
      render();
      editPin(pin);
      return;
    }

    const pin = state.pins.find((other) => String(other.n) === node.dataset.pin);
    const n = markers.indexOf(node) + 1;

    if (moved) {
      if (pin) {
        pin.at = at;
      } else {
        state.moves = state.moves.filter((move) => move.n !== n);
        const original = annotations[n - 1].at;
        // Dropping a marker back on its own spot is not a move.
        if (at[0] !== original[0] || at[1] !== original[1]) {
          state.moves.push({ n, label: annotations[n - 1].label, at });
        }
      }
      save();
      render();
    } else if (pin) {
      editPin(pin);
    } else {
      editMarker(n);
    }
  });

  frame.addEventListener('pointercancel', () => {
    drag = null;
    render();
  });

  fetch(endpoint)
    .then((response) => response.json())
    .then((stored) => {
      state = { pins: stored.pins ?? [], moves: stored.moves ?? [], notes: stored.notes ?? [] };
    })
    .catch(() => {
      error = 'Pins not loaded: the dev server did not answer.';
    })
    .then(render);
}

document.querySelectorAll('figure.plan[data-pins]').forEach(setup);
