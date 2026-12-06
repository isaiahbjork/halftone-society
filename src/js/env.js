const mq = (q) => window.matchMedia(q);
const reducedMq = mq('(prefers-reduced-motion: reduce)');
export const prefersReduced = () => reducedMq.matches;
export const finePointer = () => mq('(hover: hover) and (pointer: fine)').matches;
export const onReducedChange = (fn) => reducedMq.addEventListener('change', fn);
export const BASE = import.meta.env.BASE_URL;
