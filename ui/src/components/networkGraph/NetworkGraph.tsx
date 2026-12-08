import { useEffect, useRef } from "react";
import { select } from "d3-selection";
import { scaleLinear } from "d3-scale";
import type { CorrelationValue } from "../../api/plantgenieApi";
import { layoutFor } from "./layoutFor";

interface NetworkGraphProps {
  geneIds: string[];
  correlationValues: CorrelationValue[];
}

const NODE_RADIUS = 7;
const MINIMUM_EDGE_WIDTH = 0.5;
const MAXIMUM_EDGE_WIDTH = 4;

const adaptiveEdgeWidth = scaleLinear()
  .domain([0, 1])
  .range([MINIMUM_EDGE_WIDTH, MAXIMUM_EDGE_WIDTH]);

export default function NetworkGraph({
  geneIds,
  correlationValues,
}: NetworkGraphProps) {
  const svgReference = useRef<SVGSVGElement>(null); //ts element

  useEffect(() => {
    //React owns the board
    if (!svgReference.current) return;
    const { nodes, edges, bounds } = layoutFor(geneIds, correlationValues);
    const svg = select(svgReference.current);
    svg.selectAll("*").remove();
    svg.attr(
      "viewBox",
      `${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`
    );
    svg
      .append("g")
      .selectAll("line")
      .data(edges)
      .join("line")
      .attr("data-edge", (edge) => `${edge.partnerA}:${edge.partnerB}`)
      .attr("x1", (edge) => edge.x1)
      .attr("y1", (edge) => edge.y1)
      .attr("x2", (edge) => edge.x2)
      .attr("y2", (edge) => edge.y2)
      .attr("stroke", "#000000")
      .attr("stroke-width", (edge) =>
        adaptiveEdgeWidth(Math.abs(edge.correlation))
      )
      .append("title")
      .text(
        (edge) =>
          `${edge.partnerA} – ${edge.partnerB} · r = ${edge.correlation.toFixed(2)}`
      );
    const nodeGroups = svg
      .append("g")
      .selectAll("g")
      .data(nodes)
      .join("g")
      .attr("transform", (node) => `translate(${node.x}, ${node.y})`);
    nodeGroups
      .append("circle")
      .attr("data-node", (node) => node.geneId)
      .attr("r", NODE_RADIUS)
      .attr("fill", "#1522ce")
      .append("title")
      .text((node) => node.geneId);
  }, [geneIds, correlationValues]);
  return (
    <svg
      ref={svgReference}
      role="img"
      aria-label={`Co-expression network, ${geneIds.length} genes and ${correlationValues.length} connecti
      ↪ ons`}
      className="h-auto max-h-screen w-full"
    />
  );
}
