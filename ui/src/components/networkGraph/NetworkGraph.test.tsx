import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import NetworkGraph from "./NetworkGraph";

describe("NetworkGraph", () => {
  it("redraws with every additional run", () => {
    const { container, rerender } = render(
      <NetworkGraph geneIds={["G1", "G2", "G3"]} correlationValues={[]} />
    );
    rerender(
      <NetworkGraph geneIds={["G1", "G2", "G3"]} correlationValues={[]} />
    );
    expect(container.querySelectorAll("circle")).toHaveLength(3);
  });
  it("draws one circle per gene", () => {
    const { container } = render(
      <NetworkGraph geneIds={["G1", "G2", "G3"]} correlationValues={[]} />
    );
    expect(container.querySelectorAll("circle")).toHaveLength(3);
  });
  it("draws one line per correlated pair", () => {
    const { container } = render(
      <NetworkGraph
        geneIds={["G1", "G2", "G3"]}
        correlationValues={[{ genePair: ["G1", "G2"], correlation: 0.9 }]}
      />
    );
    expect(container.querySelectorAll("line")).toHaveLength(1);
    expect(container.querySelector('[data-edge="G1:G2"]')).toBeInTheDocument();
  });
  it("shows the IDs and correlation when hovering", () => {
    render(
      <NetworkGraph
        geneIds={["G1", "G2"]}
        correlationValues={[{ genePair: ["G1", "G2"], correlation: 0.9 }]}
      />
    );
    expect(screen.getByText("G1 – G2 · r = 0.90")).toBeInTheDocument();
    expect(screen.getByText("G1", "G2")).toBeInTheDocument();
  });
  it("draws a thicker line for a stronger correlation", () => {
    const { container } = render(
      <NetworkGraph
        geneIds={["G1", "G2", "G3"]}
        correlationValues={[
          { genePair: ["G1", "G2"], correlation: 0.9 },
          { genePair: ["G2", "G3"], correlation: 0.6 },
        ]}
      />
    );
    const strongWidth = Number(
      container
        .querySelector('[data-edge="G1:G2"]')
        ?.getAttribute("stroke-width")
    );
    const weakWidth = Number(
      container
        .querySelector('[data-edge="G2:G3"]')
        ?.getAttribute("stroke-width")
    );
    expect(strongWidth).toBeGreaterThan(weakWidth);
  });
});
