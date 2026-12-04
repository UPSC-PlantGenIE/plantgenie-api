import { describe, it, expect, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { Route, Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { server } from "../../mocks/server";
import { renderWithStore } from "../../test-utils";
import NetworkPage from "./NetworkPage";

const renderNetworkPage = (path = "/lists/abc-123/network") => {
  const { hook } = memoryLocation({ path });
  return renderWithStore(
    <Router hook={hook}>
      <Route path="/lists/:listId/network" component={NetworkPage} />
    </Router>
  );
};

const mockPopulatedList = (memberGeneIds: string[]) =>
  server.use(
    http.get("http://localhost:8000/api/v2/lists/:listId", ({ params }) => {
      return HttpResponse.json({
        listId: params.listId,
        name: "Cellulose synthases",
        description: null,
        annotationId: "picab-v2.0",
        taxonName: "Picea abies",
        createdAt: "2026-04-14 12:00:00",
        geneCount: memberGeneIds.length,
        memberGeneIds,
      });
    })
  );

describe("NetworkPage", () => {
  beforeEach(() => {
    mockPopulatedList(["PA_chr01_G000102", "PA_chr01_G000106"]);
  });
  it("offers the experiments of the genome", async () => {
    renderNetworkPage();
    expect(
      await screen.findByRole("option", { name: /picab cold roots/i })
    ).toBeInTheDocument();
  });
  it("draws the genes and the line between them", async () => {
    const { container } = renderNetworkPage();
    await screen.findByText("PA_chr01_G000102", { selector: "title" });
    expect(container.querySelectorAll("circle")).toHaveLength(2);
    expect(container.querySelectorAll("line")).toHaveLength(1);
  });
  it("names the genes that have no data in this experiment", async () => {
    mockPopulatedList([
      "PA_chr01_G000102",
      "PA_chr01_G000106",
      "PA_chr01_G999999",
    ]);
    renderNetworkPage();
    expect(
      await screen.findByText(/no data in this experiment/i)
    ).toBeInTheDocument();
    expect(await screen.findByText("PA_chr01_G999999")).toBeInTheDocument();
  });
  it("says so when the experiment has too little data", async () => {
    server.use(
      http.post(
        "http://localhost:8000/api/v2/experiments/:experimentId/correlation",
        () =>
          HttpResponse.json(
            { detail: "At least 2 genes with expression data are required" },
            { status: 422 }
          )
      )
    );
    renderNetworkPage();
    expect(
      await screen.findByText(/not enough co-expression data/i)
    ).toBeInTheDocument();
  });
  it("asks for more genes when the list has fewer than two", async () => {
    mockPopulatedList(["PA_chr01_G000102"]);
    renderNetworkPage();
    expect(await screen.findByText(/at least two genes/i)).toBeInTheDocument();
  });
  it("asks to check the connection when the server cannot be reached", async () => {
    server.use(
      http.post(
        "http://localhost:8000/api/v2/experiments/:experimentId/correlation",
        () => HttpResponse.error()
      )
    );
    renderNetworkPage();
    expect(
      await screen.findByText(/check your connection/i)
    ).toBeInTheDocument();
  });
  it("says there is not enough data when the genome has no experiments", async () => {
    server.use(
      http.get(
        "http://localhost:8000/api/v2/annotations/:annotationId/experiments",
        () => HttpResponse.json({ experiments: [] })
      )
    );
    renderNetworkPage();
    expect(
      await screen.findByText(/not enough co-expression data/i)
    ).toBeInTheDocument();
  });
  it("says when no pair of genes is correlated", async () => {
    server.use(
      http.post(
        "http://localhost:8000/api/v2/experiments/:experimentId/correlation",
        ({ params }) =>
          HttpResponse.json({
            experimentId: params.experimentId,
            geneIds: ["PA_chr01_G000102", "PA_chr01_G000106"],
            missingGeneIds: [],
            correlationValues: [],
          })
      )
    );
    renderNetworkPage();
    expect(
      await screen.findByText(/no pair of genes is correlated/i)
    ).toBeInTheDocument();
  });
});
