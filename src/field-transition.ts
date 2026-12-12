// Keep navigation native so history, keyboard and opening a new tab keep their usual behavior.
type RouteTransitionEvent = Event & {
  activation?: {from?: {url?: string | null} | null; entry?: {url?: string | null} | null} | null;
  viewTransition?: ViewTransition | null;
};

function isStudioToField(from?: string | null, to?: string | null) {
  if (!from || !to) return false;
  const a = new URL(from), b = new URL(to);
  return a.origin === b.origin && a.pathname === "/" && b.pathname === "/from-ground-up/";
}

export function installFieldTransition() {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  let pending: Promise<unknown> | undefined;
  function mark(transition: ViewTransition) {
    root.dataset.fieldTransition = "";
    const finish = transition.finished.catch(() => {}).then(() => {
      if (pending !== finish) return;
      delete root.dataset.fieldTransition;
      pending = undefined;
    });
    pending = finish;
  }
  window.addEventListener("pageswap", (raw) => {
    const {activation, viewTransition} = raw as RouteTransitionEvent;
    if (!viewTransition) return;
    if (motion.matches || !isStudioToField(location.href, activation?.entry?.url)) {
      viewTransition.skipTransition();
      return;
    }
    mark(viewTransition);
  });
  window.addEventListener("pagereveal", (raw) => {
    const {viewTransition} = raw as RouteTransitionEvent;
    if (!viewTransition) return;
    const activation = (window as Window & {navigation?: {activation?: RouteTransitionEvent["activation"]}}).navigation?.activation;
    // Browsers without Navigation API can still use the referrer for the arrival.
    if (motion.matches || !isStudioToField(activation?.from?.url ?? document.referrer, location.href)) {
      viewTransition.skipTransition();
      return;
    }
    mark(viewTransition);
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && !pending) delete root.dataset.fieldTransition;
  });
}
