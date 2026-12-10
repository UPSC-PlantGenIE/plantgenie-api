import { useEffect, useRef, useState } from "react";
import type { CorrelationValue } from "../../api/plantgenieApi";
import { buttonClassName } from "../shared/buttonClassName";
import {
  createGraphView,
  type GraphView,
  MINIMUM_ZOOM,
  MAXIMUM_ZOOM,
} from "./graphView";
import { layoutFor } from "./layoutFor";

interface NetworkGraphProps {
  geneIds: string[];
  correlationValues: CorrelationValue[];
}

export default function NetworkGraph({
  geneIds,
  correlationValues,
}: NetworkGraphProps) {
  const svgReference = useRef<SVGSVGElement>(null); //ts element
  const viewReference = useRef<GraphView | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  useEffect(() => {
    //React owns the board
    if (!svgReference.current) return;
    const view = createGraphView(svgReference.current, setZoomLevel);
    viewReference.current = view;
    return () => view.destroy(); //remove listeners after each render
  }, []);
  useEffect(() => {
    viewReference.current?.draw(layoutFor(geneIds, correlationValues));
  }, [geneIds, correlationValues]);
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-6">
        <div
          role="group"
          aria-label="Position"
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => viewReference.current?.resetPosition()}
            className={buttonClassName("secondary", "small")}
          >
            Reset position
          </button>
        </div>
        <div role="group" aria-label="Zoom" className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => viewReference.current?.zoomIn()}
            aria-label="Zoom in"
            className={buttonClassName("secondary", "small")}
          >
            +
          </button>
          <input
            type="range"
            aria-label="Zoom level"
            min={Math.log2(MINIMUM_ZOOM)}
            max={Math.log2(MAXIMUM_ZOOM)}
            step={0.05}
            value={Math.log2(zoomLevel)}
            onChange={(event) =>
              viewReference.current?.zoomTo(2 ** Number(event.target.value))
            }
            className="range-input w-40"
          />
          <button
            type="button"
            onClick={() => viewReference.current?.zoomOut()}
            aria-label="Zoom out"
            className={buttonClassName("secondary", "small")}
          >
            -
          </button>
          <button
            type="button"
            onClick={() => viewReference.current?.resetZoom()}
            className={buttonClassName("secondary", "small")}
          >
            Reset zoom
          </button>
        </div>
      </div>
      <svg
        ref={svgReference}
        role="img"
        aria-label={`Co-expression network, ${geneIds.length} genes and 
          ${correlationValues.length} connections`}
        className="h-auto max-h-screen w-full"
      />
    </div>
  );
}
