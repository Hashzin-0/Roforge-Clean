import type { ComponentProps, RefObject } from "react";
import type { RobotHead } from "robot-heads";
export const RobotHead: React.ForwardRefExoticComponent<
  ComponentProps<typeof RobotHead> & { rotationYRef?: RefObject<number>; santaHat?: boolean }
>;
