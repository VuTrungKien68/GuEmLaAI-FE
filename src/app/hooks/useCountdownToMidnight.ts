import { useEffect, useState } from "react";

interface CountdownTime {
  hours: number;
  minutes: number;
  seconds: number;
  formattedString: string;
  isExpired: boolean;
}

/**
 * Hook to calculate countdown time to next midnight (00:00 UTC)
 * Returns formatted time string and updates every second
 */
export const useCountdownToMidnight = (): CountdownTime => {
  const [countdown, setCountdown] = useState<CountdownTime>({
    hours: 0,
    minutes: 0,
    seconds: 0,
    formattedString: "00:00:00",
    isExpired: false,
  });

  useEffect(() => {
    const calculateCountdown = () => {
      // Get current time in UTC+7
      const now = new Date();
      const utcTime = now.getTime() + now.getTimezoneOffset() * 60000; // Convert to UTC
      const localTime = new Date(utcTime + 7 * 60 * 60 * 1000); // Convert to UTC+7

      // Calculate next midnight in UTC+7
      const tomorrow = new Date(localTime);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);

      // Calculate difference in seconds
      const diffSeconds = Math.floor((tomorrow.getTime() - localTime.getTime()) / 1000);

      if (diffSeconds <= 0) {
        setCountdown({
          hours: 0,
          minutes: 0,
          seconds: 0,
          formattedString: "00:00:00",
          isExpired: true,
        });
        return;
      }

      const hours = Math.floor(diffSeconds / 3600);
      const minutes = Math.floor((diffSeconds % 3600) / 60);
      const seconds = diffSeconds % 60;

      setCountdown({
        hours,
        minutes,
        seconds,
        formattedString: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`,
        isExpired: false,
      });
    };

    // Calculate immediately on mount
    calculateCountdown();

    // Update every second
    const intervalId = setInterval(calculateCountdown, 1000);

    return () => clearInterval(intervalId);
  }, []);

  return countdown;
};
