import { useCallback } from 'react';
import { useCanGoBack, useRouter, type Href } from 'expo-router';

/** Go back when a route history exists; otherwise return to the app's home route. */
export function useSafeBack(fallbackHref: Href = '/') {
  const router = useRouter();
  const canGoBack = useCanGoBack();

  return useCallback(() => {
    if (canGoBack) {
      router.back();
      return;
    }

    router.replace(fallbackHref);
  }, [canGoBack, fallbackHref, router]);
}
