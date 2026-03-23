import React from "react";
import InteriorUnifiedWorkspace from "./InteriorUnifiedWorkspace";

/**
 * Thin wrapper — passes all shared state into the unified interior workspace.
 * All editing (walls, openings, electric, sanitary, furniture) happens in one
 * interactive floor plan canvas. No separate sub-pages.
 */
export default function InteriorViewWithSwitch({ state, modules, elements, walls: wallsProp, onWallsChange, config, placement }) {
  const walls    = wallsProp ?? state.walls ?? [];
  const setWalls = (w) => {
    if (onWallsChange) onWallsChange(w);
    else if (state.setWalls) state.setWalls(w);
  };

  return (
    <InteriorUnifiedWorkspace
      state={state}
      modules={modules}
      elements={elements}
      walls={walls}
      onWallsChange={setWalls}
      config={config}
      placement={placement}
    />
  );
}