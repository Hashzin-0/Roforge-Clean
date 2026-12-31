"use client";

import { type RobotHeadState } from "robot-heads";
import { RobotHead as RobotHeadCanvas } from "@/vendor/robot-heads";
import {useSeasonalTheme} from "@/lib/use-seasonal-theme";
import type { RefObject } from "react";
import type { VoiceState } from "@/lib/voice/live-config";

const stateMap: Record<VoiceState, RobotHeadState> = {
  idle: "sleeping",
  standby: "sleeping",
  connecting: "thinking",
  listening: "listening",
  thinking: "thinking",
  speaking: "speaking",
  error: "error"
};

export function RobotHead({state,size=92,rotationYRef}:{state:VoiceState;size?:number;rotationYRef?:RefObject<number>}) {
  const {active}=useSeasonalTheme();
  return <RobotHeadCanvas
    santaHat={active==="christmas"}
    rotationYRef={rotationYRef}
    shape="rectangle"
    state={stateMap[state]}
    size={size}
    color="#b66026"
    trimColor="#efb17b"
    screenColor="#ffe0b5"
    speed={1}
    interactive={false}
    floorShadow={false}
    aria-label={"Robô Roforge: "+state}
  />;
}
