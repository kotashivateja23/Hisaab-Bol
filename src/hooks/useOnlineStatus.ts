import { useEffect, useRef, useState } from "react";

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [reconnectedCount, setReconnectedCount] = useState(0);
  const wasOfflineRef = useRef<boolean>(!isOnline);

  useEffect(() => {
    const syncStatus = () => {
      const next = typeof navigator !== "undefined" ? navigator.onLine : true;
      setIsOnline(next);
      if (!next) {
        wasOfflineRef.current = true;
      } else if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        setReconnectedCount((c) => c + 1);
      }
    };

    window.addEventListener("online", syncStatus);
    window.addEventListener("offline", syncStatus);

    return () => {
      window.removeEventListener("online", syncStatus);
      window.removeEventListener("offline", syncStatus);
    };
  }, []);

  return { isOnline, reconnectedCount };
}
