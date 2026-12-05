import type { BoopFace } from "boopface";
import type { HTMLAttributes, Ref } from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "boop-face": HTMLAttributes<HTMLElement> & {
        "antenna-drag"?: string;
        "auto-sleep"?: string;
        color?: string;
        motion?: string;
        "press-squeeze"?: string;
        ref?: Ref<BoopFace>;
        size?: string;
        skin?: string;
      };
    }
  }
}
