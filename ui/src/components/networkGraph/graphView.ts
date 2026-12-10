import { select } from "d3-selection";
import { scaleLinear } from "d3-scale";
import { zoom, zoomIdentity, zoomTransform } from "d3-zoom";
import type { D3ZoomEvent } from "d3-zoom";
import type { Layout } from "./layoutFor";

const NODE_RADIUS = 7;
const MINIMUM_EDGE_WIDTH = 0.5;
const MAXIMUM_EDGE_WIDTH = 4;
export const MINIMUM_ZOOM = 0.25;
export const MAXIMUM_ZOOM = 8;
const ZOOM_STEP = 1.4;

const adaptiveEdgeWidth = scaleLinear()
  .domain([0, 1])
  .range([MINIMUM_EDGE_WIDTH, MAXIMUM_EDGE_WIDTH]);

export interface GraphView {
  draw: (layout: Layout) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  zoomTo: (scale: number) => void;
  resetZoom: () => void;
  resetPosition: () => void;
  destroy: () => void;
}

export function createGraphView(
  svgElement: SVGSVGElement,
  onZoom: (scale: number) => void
): GraphView {
  const svg = select(svgElement);
  const scene = svg.append("g");
  let frame = { x: 0, y: 0, width: 0, height: 0 }; //empty frame prop
  const zoomBehavior = zoom<SVGSVGElement, unknown>()
    .extent(() => [
      [frame.x, frame.y],
      [frame.x + frame.width, frame.y + frame.height],
    ])
    .scaleExtent([MINIMUM_ZOOM, MAXIMUM_ZOOM])
    .on("zoom", (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
      scene.attr("transform", event.transform.toString());
      onZoom(event.transform.k);
    });
  svg.call(zoomBehavior);
  return {
    draw: ({ nodes, edges, bounds }) => {
      frame = bounds;
      svg.attr(
        "viewBox",
        `${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`
      );
      scene.selectAll("*").remove();
      scene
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
      scene
        .append("g")
        .selectAll("circle")
        .data(nodes)
        .join("circle")
        .attr("data-node", (node) => node.geneId)
        .attr("cx", (node) => node.x)
        .attr("cy", (node) => node.y)
        .attr("r", NODE_RADIUS)
        .attr("fill", "#1522ce")
        .append("title")
        .text((node) => node.geneId);
    },
    zoomIn: () => svg.call(zoomBehavior.scaleBy, ZOOM_STEP),
    zoomOut: () => svg.call(zoomBehavior.scaleBy, 1 / ZOOM_STEP),
    zoomTo: (scale) => svg.call(zoomBehavior.scaleTo, scale),
    resetZoom: () => svg.call(zoomBehavior.scaleTo, 1),
    resetPosition: () =>
      svg.call(
        zoomBehavior.transform,
        zoomIdentity.scale(zoomTransform(svgElement).k)
      ),
    destroy: () => {
      svg.on(".zoom", null);
      scene.remove();
    },
  };
}
