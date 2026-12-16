import type { CorrelationValue } from "../../api/plantgenieApi";
import { extent } from "d3-array";
import {
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";

interface SimulationNode extends SimulationNodeDatum {
  geneId: string;
}

interface SimulationLink extends SimulationLinkDatum<SimulationNode> {
  correlation: number;
}

const FRAME_SIZE = 600;
const LINE_LENGTH = 80;
const CHARGE_STRENGTH = -200;
const GRAVITY_STRENGTH = 0.08;
const TICK_COUNT = 300; //nodes appear at once
const FRAME_PADDING = 60;

export interface Layout {
  nodes: PositionedNode[];
  edges: PositionedEdge[];
  bounds: Bounds;
}

interface PositionedNode {
  geneId: string;
  x: number;
  y: number;
}

interface PositionedEdge {
  partnerA: string;
  partnerB: string;
  correlation: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function layoutFor(
  geneIds: string[],
  correlationValues: CorrelationValue[]
): Layout {
  const middle = FRAME_SIZE / 2;
  const nodes: SimulationNode[] = geneIds.map((geneId) => ({ geneId }));
  const edges: SimulationLink[] = correlationValues.map((connection) => ({
    source: connection.genePair[0],
    target: connection.genePair[1],
    correlation: connection.correlation,
  }));
  forceSimulation(nodes)
    .force(
      "link",
      forceLink<SimulationNode, SimulationLink>(edges)
        .id((node) => node.geneId)
        .distance(LINE_LENGTH)
    )
    .force("charge", forceManyBody().strength(CHARGE_STRENGTH))
    .force("x", forceX(middle).strength(GRAVITY_STRENGTH))
    .force("y", forceY(middle).strength(GRAVITY_STRENGTH))
    .stop()
    .tick(TICK_COUNT);
  const positionedNodes = nodes.map((node) => ({
    geneId: node.geneId,
    x: node.x ?? middle,
    y: node.y ?? middle,
  }));
  const [leftmost = middle, rightmost = middle] = extent(
    positionedNodes,
    (node) => node.x
  );
  const [topmost = middle, bottommost = middle] = extent(
    positionedNodes,
    (node) => node.y
  );
  return {
    nodes: positionedNodes,
    bounds: {
      x: leftmost - FRAME_PADDING,
      y: topmost - FRAME_PADDING,
      width: rightmost - leftmost + 2 * FRAME_PADDING,
      height: bottommost - topmost + 2 * FRAME_PADDING,
    },
    edges: edges.map((link) => {
      const source = link.source as SimulationNode;
      const target = link.target as SimulationNode;
      return {
        partnerA: source.geneId,
        partnerB: target.geneId,
        correlation: link.correlation,
        x1: source.x ?? middle,
        y1: source.y ?? middle,
        x2: target.x ?? middle,
        y2: target.y ?? middle,
      };
    }),
  };
}
