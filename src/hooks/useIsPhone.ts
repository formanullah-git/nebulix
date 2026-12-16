import { useEffect, useState } from "react";

/** Phones in either orientation (matches the custom `md` variant in styles.css). */
export const PHONE_QUERY = "(max-width: 767px), (max-height: 500px)";
const QUERY = PHONE_QUERY;

/** True on phone-sized screens (matches Tailwind's `md` breakpoint). */
export function useIsPhone() {
  const [phone, setPhone] = useState(() => typeof window !== "undefined" && window.matchMedia(QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const on = () => setPhone(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return phone;
}
