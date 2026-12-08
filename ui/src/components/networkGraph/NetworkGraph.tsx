import { useEffect, useRef } from "react";
import type { CorrelationValue } from "../../api/plantgenieApi";
import { buttonClassName } from "../shared/buttonClassName";
import { createGraphView, type GraphView } from "./graphView";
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
  useEffect(() => {
    //React owns the board
    if (!svgReference.current) return;
    const view = createGraphView(svgReference.current);
    viewReference.current = view;
    return () => view.destroy(); //remove listeners after each render
  }, []);
  useEffect(() => {
    viewReference.current?.draw(layoutFor(geneIds, correlationValues));
  }, [geneIds, correlationValues]);
  return (
    <div>
      <div className="mb-3 flex gap-2">
        <button
          type="button"
          onClick={() => viewReference.current?.resetPosition()}
          className={buttonClassName("secondary", "small")}
        >
          Reset position
        </button>
        <button
          type="button"
          onClick={() => viewReference.current?.zoomIn()}
          aria-label="Zoom in"
          className={buttonClassName("secondary", "small")}
        >
          +
        </button>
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
