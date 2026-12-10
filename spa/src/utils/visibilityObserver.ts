// One IntersectionObserver for all the programs of the schedule grid (viewport as root).
// Each observed element has its own callback: the visibility is the element's own state,
// so it can't go stale when programs are unmounted and mounted again (day or collection change).

type VisibilityCallback = (isVisible: boolean) => void;

const callbacks = new WeakMap<Element, VisibilityCallback>();
let observer: IntersectionObserver|null = null;

function getObserver(): IntersectionObserver {
  if (observer === null) {
    observer = new IntersectionObserver((entries) => {
      // in order: the last entry of an element is its current state
      entries.forEach((entry) => {
        callbacks.get(entry.target)?.(entry.isIntersecting);
      });
    });
  }

  return observer;
}

// The callback is called once soon after (initial state), then at each change
function observeVisibility(el: Element, callback: VisibilityCallback): void {
  callbacks.set(el, callback);
  getObserver().observe(el);
}

function unobserveVisibility(el: Element): void {
  callbacks.delete(el);
  observer?.unobserve(el);
}

export default {
  observeVisibility,
  unobserveVisibility
};
