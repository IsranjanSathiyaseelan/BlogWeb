import { useEffect, useState } from "react";

type ResourceState<T> =
  | { status: "loading" | "error"; data?: undefined }
  | { status: "ready"; data: T };

export function useDashboardResource<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<ResourceState<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ status: "ready", data });
      },
      () => {
        if (!controller.signal.aborted) setState({ status: "error" });
      },
    );

    return () => controller.abort();
  }, [load, attempt]);

  function reload() {
    setState({ status: "loading" });
    setAttempt((current) => current + 1);
  }

  return { ...state, reload };
}
