import { describe, it, expect } from "vitest";
import { layoutFor } from "./layoutFor";
import type { CorrelationValue } from "../../api/plantgenieApi";

const pair = (first: string, second: string): CorrelationValue => ({
  genePair: [first, second],
  correlation: 0.9,
});

describe("layoutFor", () => {
  it("gives every gene a default position", () => {
    const { nodes } = layoutFor(["G1", "G2", "G3"], []);
    expect(nodes.map((node) => node.geneId)).toEqual(["G1", "G2", "G3"]);
  });
  it("never produces a position that is not a number", () => {
    const { nodes } = layoutFor(["G1", "G2", "G3"], [pair("G1", "G2")]);
    for (const node of nodes) {
      expect(Number.isFinite(node.x)).toBe(true);
      expect(Number.isFinite(node.y)).toBe(true);
    }
  });
  it("ends every line on the dots of the two genes it joins", () => {
    const { edges } = layoutFor(["G1", "G2"], [pair("G1", "G2")]);
    expect(edges).toHaveLength(1);
    expect(edges[0].source).toMatchObject({ geneId: "G1" });
    expect(edges[0].target).toMatchObject({ geneId: "G2" });
  });
  it("reports a frame that holds every gene", () => {
    const geneIds = Array.from({ length: 100 }, (_, index) => `G${index}`);
    const { nodes, bounds } = layoutFor(geneIds, [pair("G0", "G1")]);
    for (const node of nodes) {
      expect(node.x).toBeGreaterThanOrEqual(bounds.x);
      expect(node.x).toBeLessThanOrEqual(bounds.x + bounds.width);
      expect(node.y).toBeGreaterThanOrEqual(bounds.y);
      expect(node.y).toBeLessThanOrEqual(bounds.y + bounds.height);
    }
  });
  it("leaves the data it was given untouched", () => {
    const correlationValues = Object.freeze([
      Object.freeze(pair("G1", "G2")),
    ]) as CorrelationValue[];
    expect(() => layoutFor(["G1", "G2"], correlationValues)).not.toThrow();
  });
  it("gives the same picture for the same data", () => {
    const first = layoutFor(["G1", "G2", "G3"], [pair("G1", "G2")]);
    const second = layoutFor(["G1", "G2", "G3"], [pair("G1", "G2")]);
    expect(second.nodes).toEqual(first.nodes);
    expect(second.bounds).toEqual(first.bounds);
  });
  it("keeps genes without a line near the middle", () => {
    const mockIds = ["A", "B", "C", "D", "E", "F", "G", "H"];
    const pairedGenes = layoutFor(mockIds, [pair("A", "B")]);
    const lonelyNodes = pairedGenes.nodes.filter(
      (node) => node.geneId !== "A" && node.geneId !== "B"
    );
    for (const node of lonelyNodes) {
      const distance = Math.hypot((node.x ?? 0) - 300, (node.y ?? 0) - 300);
      expect(distance).toBeLessThan(200);
    }
  });
});
