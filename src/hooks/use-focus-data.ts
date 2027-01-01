import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/**
 * Loads data every time the screen comes into focus, so lists refresh
 * after the user adds something in a pushed or modal screen.
 * `load` must be stable: wrap it in useCallback with its dependencies.
 */
export function useFocusData<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | undefined>(undefined);

  const reload = useCallback(async () => {
    setData(await load());
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      load().then((result) => {
        if (!cancelled) setData(result);
      });
      return () => {
        cancelled = true;
      };
    }, [load])
  );

  return { data, reload };
}
