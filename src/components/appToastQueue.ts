import { UNSTABLE_ToastQueue as ToastQueue } from 'react-aria-components';
import { flushSync } from 'react-dom';

export type AppToastContent = {
  title: string;
  description?: string;
};

export const toastQueue = new ToastQueue<AppToastContent>({
  wrapUpdate(fn) {
    if (typeof document !== 'undefined' && 'startViewTransition' in document) {
      (document as { startViewTransition: (callback: () => void) => void }).startViewTransition(
        () => {
          flushSync(fn);
        },
      );
    } else {
      fn();
    }
  },
});
