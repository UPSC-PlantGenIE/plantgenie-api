import { select } from "d3-selection";
import { scaleLinear } from "d3-scale";
import { zoom, zoomIdentity, zoomTransform } from "d3-zoom";
import { drag } from "d3-drag";

import type { D3ZoomEvent } from "d3-zoom";
import type { Layout, SimulationNode, SimulationLink } from "./layoutFor";
import type { Simulation } from "d3-force";

const NODE_RADIUS = 7;
const MINIMUM_EDGE_WIDTH = 0.5;
const MAXIMUM_EDGE_WIDTH = 4;
export const MINIMUM_ZOOM = 0.25;
export const MAXIMUM_ZOOM = 8;
const ZOOM_STEP = 1.4;
const DRAG_ALPHA = 0.3;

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

function stopAt(end: SimulationLink["source"]) {
  return (end as SimulationNode).geneId;
}

export function createGraphView(
  svgElement: SVGSVGElement,
  onZoom: (scale: number) => void
): GraphView {
  const svg = select(svgElement);
  const scene = svg.append("g");
  let frame = { x: 0, y: 0, width: 0, height: 0 }; //empty frame prop
  let liveSimulation: Simulation<SimulationNode, SimulationLink> | null = null;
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
    draw: ({ nodes, edges, simulation, bounds }) => {
      liveSimulation?.stop();
      liveSimulation = simulation;
      frame = bounds;
      svg.attr(
        "viewBox",
        `${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`
      );
      scene.selectAll("*").remove();
      const lines = scene
        .append("g")
        .selectAll("line")
        .data(edges)
        .join("line")
        .attr(
          "data-edge",
          (edge) => `${stopAt(edge.source)}:${stopAt(edge.target)}`
        )
        .attr("stroke", "#000000")
        .attr("stroke-width", (edge) =>
          adaptiveEdgeWidth(Math.abs(edge.correlation))
        );
      lines
        .append("title")
        .text(
          (edge) =>
            `${stopAt(edge.source)} – ${stopAt(edge.target)} · r = ${edge.correlation.toFixed(2)}`
        );
      const circles = scene
        .append("g")
        .selectAll<SVGCircleElement, SimulationNode>("circle")
        .data(nodes)
        .join("circle")
        .attr("data-node", (node) => node.geneId)
        .attr("r", NODE_RADIUS)
        .attr("fill", "#1522ce");
      circles.append("title").text((node) => node.geneId);

      const place = () => {
        lines
          .attr("x1", (link) => (link.source as SimulationNode).x ?? 0)
          .attr("y1", (link) => (link.source as SimulationNode).y ?? 0)
          .attr("x2", (link) => (link.target as SimulationNode).x ?? 0)
          .attr("y2", (link) => (link.target as SimulationNode).y ?? 0);
        circles
          .attr("cx", (node) => node.x ?? 0)
          .attr("cy", (node) => node.y ?? 0);
      };
      place();
      simulation.on("tick", place);

      circles.call(
        drag<SVGCircleElement, SimulationNode>()
          .container(scene.node() as SVGGElement)
          .on("start", (event, node) => {
            if (!event.active) simulation.alphaTarget(DRAG_ALPHA).restart();
            node.fx = node.x;
            node.fy = node.y;
          })
          .on("drag", (event, node) => {
            node.fx = event.x;
            node.fy = event.y;
          })
          .on("end", (event) => {
            if (!event.active) simulation.alphaTarget(0);
          })
      );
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
      liveSimulation?.stop();
      svg.on(".zoom", null);
      scene.remove();
    },
  };
}
