"use client";

import { HOUSE_COORDS } from "@/lib/catalog";
import { ParkCityTime } from "./ParkCityTime";

/**
 * The hero's live readout, after the HUD chips on topsightgolf.com: Park City's clock, the house's
 * coordinates and the opening year. (The visitor's own hour is the coordinate line under the buttons.) Square glass chips, not pills (brand rule).
 */
export function HeroHud({ opening }: { opening: string }) {
  return (
    <div className="hud" aria-label="Live from Park City">
      <span className="chip chip--live">
        <span className="dot" aria-hidden="true" />
        Park City <ParkCityTime />
      </span>
      <span className="chip">{HOUSE_COORDS}</span>
      <span className="chip">
        Opening <b>{opening}</b>
      </span>
    </div>
  );
}
