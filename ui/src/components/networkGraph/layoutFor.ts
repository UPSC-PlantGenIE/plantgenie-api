import type { CorrelationValue } from "../../api/plantgenieApi";
import { extent } from "d3-array";
import {
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";

const FRAME_SIZE = 600;
const LINE_LENGTH = 80;
const CHARGE_STRENGTH = -200;
const GRAVITY_STRENGTH = 0.08;
const TICK_COUNT = 300; //nodes to appear at once, but for bigger graph=slower
const FRAME_PADDING = 60;

export interface Layout {
  nodes: SimulationNode[];
  edges: SimulationLink[];
  simulation: Simulation<SimulationNode, SimulationLink>;
  bounds: Bounds;
}

export interface SimulationNode extends SimulationNodeDatum {
  geneId: string;
}

export interface SimulationLink extends SimulationLinkDatum<SimulationNode> {
  correlation: number;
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
  const simulation = forceSimulation(nodes)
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
  const [leftmost = middle, rightmost = middle] = extent(
    nodes,
    (node) => node.x
  );
  const [topmost = middle, bottommost = middle] = extent(
    nodes,
    (node) => node.y
  );
  return {
    nodes,
    edges,
    simulation,
    bounds: {
      x: leftmost - FRAME_PADDING,
      y: topmost - FRAME_PADDING,
      width: rightmost - leftmost + 2 * FRAME_PADDING,
      height: bottommost - topmost + 2 * FRAME_PADDING,
    },
  };
}
