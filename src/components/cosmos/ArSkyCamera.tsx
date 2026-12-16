import { useFrame, useThree } from "@react-three/fiber";
import { arSky, stopArSky } from "@/lib/arSky";
import { useCosmos } from "@/store/cosmos";

let heldControls = false;

/** In My Sky's AR mode, the camera follows the phone (runs after the camera rig). */
export function ArSkyCamera() {
  const controls = useThree((s) => s.controls) as { enabled: boolean } | null;
  useFrame(({ camera }) => {
    if (!arSky.active) {
      // Hand touch control back only if AR mode was what took it away.
      if (heldControls && controls) controls.enabled = true;
      heldControls = false;
      return;
    }
    if (useCosmos.getState().scale !== "sky") {
      stopArSky();
      return;
    }
    if (controls && controls.enabled) {
      controls.enabled = false;
      heldControls = true;
    }
    if (arSky.target) camera.quaternion.slerp(arSky.target, 0.22);
  });
  return null;
}
