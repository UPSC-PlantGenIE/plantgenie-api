import { describe, it, expect } from "vitest";
import {
  render,
  screen,
  fireEvent,
  createEvent,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NetworkGraph from "./NetworkGraph";

describe("NetworkGraph", () => {
  describe("BasicFunction", () => {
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
      expect(
        container.querySelector('[data-edge="G1:G2"]')
      ).toBeInTheDocument();
    });
    it("shows the IDs and correlation when hovering", () => {
      render(
        <NetworkGraph
          geneIds={["G1", "G2"]}
          correlationValues={[{ genePair: ["G1", "G2"], correlation: 0.9 }]}
        />
      );
      expect(screen.getByText("G1 – G2 · r = 0.90")).toBeInTheDocument();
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
  describe("zoom", () => {
    const renderGraph = () =>
      render(
        <NetworkGraph
          geneIds={["G1", "G2"]}
          correlationValues={[{ genePair: ["G1", "G2"], correlation: 0.9 }]}
        />
      );
    const sceneOf = (container: HTMLElement) =>
      container.querySelector("svg > g") as SVGGElement;
    it("keeps the size but goes back to the start with Reset position", async () => {
      const { container } = renderGraph();
      await userEvent.click(screen.getByRole("button", { name: "Zoom in" }));
      await userEvent.click(
        screen.getByRole("button", { name: "Reset position" })
      );
      expect(sceneOf(container).getAttribute("transform")).toBe(
        "translate(0,0) scale(1.4)"
      );
    });
    it("enlarges the picture with the plus button", async () => {
      const { container } = renderGraph();
      await userEvent.click(screen.getByRole("button", { name: "Zoom in" }));
      expect(sceneOf(container).getAttribute("transform")).toContain(
        "scale(1.4)"
      );
    });
    it("shrinks the picture with the minus button", async () => {
      const { container } = renderGraph();
      await userEvent.click(screen.getByRole("button", { name: "Zoom out" }));
      expect(sceneOf(container).getAttribute("transform")).toContain(
        "scale(0.71"
      );
    });
    it("goes back to the original size with Reset zoom", async () => {
      const { container } = renderGraph();
      await userEvent.click(screen.getByRole("button", { name: "Zoom in" }));
      await userEvent.click(screen.getByRole("button", { name: "Reset zoom" }));
      expect(sceneOf(container).getAttribute("transform")).toContain(
        "scale(1)"
      );
    });
    it("zooms with the slider", () => {
      const { container } = renderGraph();
      fireEvent.change(screen.getByLabelText("Zoom level"), {
        target: { value: "1" },
      });
      expect(sceneOf(container).getAttribute("transform")).toContain(
        "scale(2)"
      );
    });
    it("moves the slider when the plus button is used", async () => {
      renderGraph();
      await userEvent.click(screen.getByRole("button", { name: "Zoom in" }));
      expect(
        Number(screen.getByLabelText("Zoom level").getAttribute("value"))
      ).toBeCloseTo(0.5, 1);
    });
  });
  describe("drag", () => {
    const mouseEventOn = (
      target: Element | Window,
      type: "mouseDown" | "mouseMove" | "mouseUp",
      clientX: number,
      clientY: number
    ) => {
      const event = createEvent[type](target, { clientX, clientY });
      Object.defineProperty(event, "view", { value: window });
      fireEvent(target, event);
    };

    it("keeps a gene where it was dropped", async () => {
      const { container } = render(
        <NetworkGraph
          geneIds={["G1", "G2"]}
          correlationValues={[{ genePair: ["G1", "G2"], correlation: 0.9 }]}
        />
      );
      const circle = container.querySelector('[data-node="G1"]') as Element;
      const before = Number(circle.getAttribute("cx"));
      mouseEventOn(circle, "mouseDown", 0, 0);
      mouseEventOn(window, "mouseMove", 400, 300);
      mouseEventOn(window, "mouseUp", 400, 300);
      await waitFor(() => {
        expect(Number(circle.getAttribute("cx"))).toBeGreaterThan(before + 300);
      });
    });
  });
});
