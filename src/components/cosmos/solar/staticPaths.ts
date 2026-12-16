import { createContext, useContext } from "react";
import { useCosmos } from "@/store/cosmos";

/**
 * Whether fixed orbit outlines (planet ellipses, the Moon's path, comet orbits,
 * probe routes) are drawn. The "Solar System in Motion" layer turns them off so
 * the real spiral paths through the galaxy are what you see.
 */
export const StaticPaths = createContext(true);

export const useStaticOrbits = () => {
  const showOrbits = useCosmos((s) => s.showOrbits);
  return useContext(StaticPaths) && showOrbits;
};
