/*
  Horizontal drag and swipe from pointer events (mouse, touch, pen), for the schedule grid.
  Replaces hammerjs, with the defaults of its pan and swipe recognizers (threshold, swipe speed and its computation).

  The element needs "touch-action: pan-y" in css: on touch screens the browser keeps the vertical scroll
  (it sends pointercancel when it takes the gesture) and lets the horizontal moves come here.

  The moves are listened to on window during a press only (as hammer did): the click on what is under the pointer
  works as before, no pointer capture that would send it to the element instead.
*/

// px moved before a drag starts
const THRESHOLD = 10;
// px/ms: a swipe needs this average speed over the whole gesture
const SWIPE_VELOCITY = 0.3;
// ms: the swipe speed given to the handler is the speed over the last interval of this length
const VELOCITY_INTERVAL = 25;

export interface HorizontalDragHandlers {
  start: () => void
  // px moved since the previous call (the whole distance from the press on the first call)
  move: (dx: number) => void
  end: () => void
  // after end(), px/ms, negative to the left
  swipe: (velocityX: number) => void
}

// returns the function removing the listeners
const horizontalDrag = (el: HTMLElement, handlers: HorizontalDragHandlers): () => void => {
  let pointerId: number | null = null;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let lastX = 0;
  let intervalX = 0;
  let intervalTime = 0;
  let velocityX = 0;

  const updateVelocity = (x: number, time: number) => {
    const elapsed = time - intervalTime;

    if (elapsed > VELOCITY_INTERVAL) {
      velocityX = (x - intervalX) / elapsed;
      intervalX = x;
      intervalTime = time;
    }
  };

  // onMove, onUp and onCancel are defined below: they call it (only run after they all exist)
  const stopListening = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    pointerId = null;
  };

  const cancel = () => {
    stopListening();

    if (dragging) {
      dragging = false;
      handlers.end();
    }
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) {
      return;
    }

    updateVelocity(e.clientX, e.timeStamp);

    if (!dragging) {
      const dx = Math.abs(e.clientX - startX);
      const dy = Math.abs(e.clientY - startY);

      // a vertical gesture: not a drag (on touch screens the browser scrolls the page)
      if (dy > THRESHOLD && dy > dx) {
        stopListening();
        return;
      }

      if (dx <= THRESHOLD) {
        return;
      }

      dragging = true;
      handlers.start();
    }

    if (e.clientX !== lastX) {
      handlers.move(e.clientX - lastX);
      lastX = e.clientX;
    }
  };

  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) {
      return;
    }

    stopListening();

    if (!dragging) {
      return;
    }

    dragging = false;
    updateVelocity(e.clientX, e.timeStamp);

    if (e.clientX !== lastX) {
      handlers.move(e.clientX - lastX);
    }

    handlers.end();

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const elapsed = e.timeStamp - startTime;

    if (Math.abs(dx) >= Math.abs(dy) && elapsed > 0 && Math.abs(dx / elapsed) > SWIPE_VELOCITY) {
      handlers.swipe(velocityX);
    }
  };

  const onCancel = (e: PointerEvent) => {
    if (e.pointerId === pointerId) {
      cancel();
    }
  };

  const onDown = (e: PointerEvent) => {
    // first finger only, main mouse button only
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) {
      return;
    }

    // the end of a previous gesture was missed (e.g. released out of the window)
    if (pointerId !== null) {
      cancel();
    }

    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    startTime = e.timeStamp;
    lastX = startX;
    intervalX = startX;
    intervalTime = startTime;
    velocityX = 0;

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  };

  el.addEventListener('pointerdown', onDown);

  return () => {
    el.removeEventListener('pointerdown', onDown);
    stopListening();
  };
};

export default horizontalDrag;
