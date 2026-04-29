let dragState = null;
let dragGhost = null;
let placeholder = null;
let dropTarget = null;

export function makeSortable(container, options = {}) {
  if (!container) return;

  const {
    handle = '[data-drag-handle]',
    item = '[data-drag-item]',
    onReorder = () => {},
    axis = 'y',
    ghostClass = 'drag-ghost',
    placeholderClass = 'drag-placeholder',
    animationDuration = 200,
  } = options;

  container.addEventListener('pointerdown', (e) => {
    const handleEl = e.target.closest(handle);
    if (!handleEl) return;

    const itemEl = handleEl.closest(item);
    if (!itemEl) return;

    e.preventDefault();

    const rect = itemEl.getBoundingClientRect();
    const siblings = [...container.querySelectorAll(item)];
    const index = siblings.indexOf(itemEl);

    dragState = {
      container,
      itemEl,
      index,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      width: rect.width,
      height: rect.height,
      siblings,
      axis,
      animationDuration,
      ghostClass,
      placeholderClass,
      onReorder,
      moved: false,
    };

    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onPointerUp);
  });
}

function onPointerMove(e) {
  if (!dragState) return;

  const { itemEl, startX, startY, offsetX, offsetY, width, height, axis, ghostClass, placeholderClass, container } = dragState;

  if (!dragState.moved) {
    const dx = Math.abs(e.clientX - startX);
    const dy = Math.abs(e.clientY - startY);
    if (dx < 5 && dy < 5) return;
    dragState.moved = true;
    startDrag(e);
  }

  const x = e.clientX - offsetX;
  const y = e.clientY - offsetY;

  if (dragGhost) {
    if (axis === 'y') {
      dragGhost.style.transform = `translateY(${e.clientY - dragState.startY}px)`;
    } else {
      dragGhost.style.transform = `translate(${e.clientX - dragState.startX}px, ${e.clientY - dragState.startY}px)`;
    }
  }

  const items = [...container.querySelectorAll(dragState.placeholderClass ? `:not(.${placeholderClass})` : '[data-drag-item]')];
  const currentItem = placeholder || itemEl;
  const validItems = items.filter(el => el !== currentItem && el.dataset.dragItem !== undefined);

  let closestItem = null;
  let closestDist = Infinity;

  for (const item of validItems) {
    const rect = item.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    const midX = rect.left + rect.width / 2;
    const dist = axis === 'y' ? Math.abs(e.clientY - midY) : Math.abs(e.clientX - midX);
    if (dist < closestDist) {
      closestDist = dist;
      closestItem = item;
    }
  }

  if (closestItem) {
    const rect = closestItem.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    const isAfter = axis === 'y' ? e.clientY > midY : e.clientX > (rect.left + rect.width / 2);

    if (placeholder) {
      if (isAfter) {
        closestItem.after(placeholder);
      } else {
        closestItem.before(placeholder);
      }
    }
  }
}

function startDrag(e) {
  const { itemEl, width, height, ghostClass, placeholderClass } = dragState;

  dragGhost = itemEl.cloneNode(true);
  dragGhost.classList.add(ghostClass);
  dragGhost.style.position = 'fixed';
  dragGhost.style.width = `${width}px`;
  dragGhost.style.height = `${height}px`;
  dragGhost.style.zIndex = '10000';
  dragGhost.style.pointerEvents = 'none';
  dragGhost.style.opacity = '0.85';
  dragGhost.style.transition = 'none';
  document.body.appendChild(dragGhost);

  placeholder = document.createElement('div');
  placeholder.classList.add(placeholderClass);
  placeholder.style.width = `${width}px`;
  placeholder.style.height = `${height}px`;
  placeholder.style.transition = `all ${dragState.animationDuration}ms ease`;

  itemEl.parentNode.insertBefore(placeholder, itemEl);
  itemEl.style.display = 'none';
}

function onPointerUp(e) {
  document.removeEventListener('pointermove', onPointerMove);
  document.removeEventListener('pointerup', onPointerUp);

  if (!dragState) return;

  const { itemEl, container, onReorder, moved } = dragState;

  if (moved && placeholder) {
    const itemSelector = '[data-drag-item]';
    const newSiblings = [...container.querySelectorAll(itemSelector)].filter(el => el !== itemEl);

    if (placeholder.parentNode) {
      placeholder.replaceWith(itemEl);
    }
    itemEl.style.display = '';

    const allItems = [...container.querySelectorAll(itemSelector)];
    const newIndex = allItems.indexOf(itemEl);
    const oldIndex = dragState.index;

    if (oldIndex !== newIndex) {
      const ids = allItems.map(el => el.dataset.dragItem);
      onReorder(ids, oldIndex, newIndex);
    }
  } else {
    itemEl.style.display = '';
  }

  if (dragGhost && dragGhost.parentNode) {
    dragGhost.remove();
  }
  if (placeholder && placeholder.parentNode) {
    placeholder.remove();
  }

  dragState = null;
  dragGhost = null;
  placeholder = null;
}

export function destroySortable(container) {
  if (dragState && dragState.container === container) {
    document.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('pointerup', onPointerUp);
    dragState = null;
  }
}
