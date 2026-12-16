import { useState } from "react";
import { Link, useParams } from "wouter";
import {
  useGetCorrelationQuery,
  useGetExperimentsQuery,
  useGetListQuery,
} from "../../api/plantgenieApi";
import NetworkGraph from "./NetworkGraph";
//import { buttonClassName } from "../shared/buttonClassName";
//no export yet

export default function NetworkPage() {
  const { listId } = useParams<{ listId: string }>();
  const { data: list } = useGetListQuery(listId ?? "", { skip: !listId });
  const annotationId = list?.annotationId ?? "";
  const geneIds = list?.memberGeneIds ?? [];
  const { data: experiments } = useGetExperimentsQuery(annotationId, {
    skip: !annotationId,
  });
  const [chosenExperimentId, setChosenExperimentId] = useState<string | null>(
    null
  );
  //no default experiment
  const experimentId = chosenExperimentId ?? experiments?.[0]?.id ?? null;
  const experiment = experiments?.find((option) => option.id === experimentId);
  const hasEnoughGenes = geneIds.length >= 2;
  const {
    currentData: correlation,
    isFetching,
    isError,
    error,
  } = useGetCorrelationQuery(
    { experimentId: experimentId ?? "", geneIds },
    { skip: !experimentId || !hasEnoughGenes }
  );
  const hasNotEnoughData =
    (experiments && experiments.length === 0) ||
    (isError &&
      error !== undefined &&
      "status" in error &&
      error.status === 422);

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-8">
      <nav className="text-xs text-muted" aria-label="Breadcrumb">
        <Link href="/lists" className="hover:text-heading">
          My Lists
        </Link>
        <span className="px-2">/</span>
        <Link href={`/lists/${listId}`} className="hover:text-heading">
          {list?.name ?? "List"}
        </Link>
        <span className="px-2">/</span>
        <span>Network graph</span>
      </nav>

      <article className="mt-6 rounded-xl border border-border bg-card px-6 py-5 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-heading">
              {list?.name ?? "Network graph"}
            </h1>
            <p className="mt-1 text-sm text-muted">Co-expression network</p>
          </div>
          <div className="shrink-0">
            <label
              htmlFor="experiment"
              className="block text-xs font-semibold text-muted"
            >
              Experiment
            </label>
            <select
              id="experiment"
              value={experimentId ?? ""}
              onChange={(event) => setChosenExperimentId(event.target.value)}
              className="mt-1 h-8 w-64 rounded-md border border-border bg-card px-2 text-xs font-medium text-heading"
            >
              {(experiments ?? []).map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
            {experiment?.description && (
              <p className="mt-2 w-64 text-xs text-muted">
                {experiment.description}
              </p>
            )}
          </div>
        </div>
      </article>

      {list && !hasEnoughGenes && (
        <p className="mt-6 text-sm text-muted">
          A network needs at least two genes. Add more genes to this list.
        </p>
      )}
      {hasNotEnoughData && (
        <p className="mt-6 text-sm text-muted">
          There is not enough co-expression data for your genes in this
          experiment.
        </p>
      )}
      {isError && !hasNotEnoughData && (
        <p className="mt-6 text-sm text-muted">
          Could not load the network. Check your connection and try again.
        </p>
      )}

      {correlation && (
        <section className="mt-6 rounded-xl border border-border bg-card px-6 py-5 shadow-card">
          <NetworkGraph
            geneIds={correlation.geneIds}
            correlationValues={correlation.correlationValues}
          />
          <p className="mt-4 text-xs text-muted">
            {correlation.correlationValues.length === 0
              ? "No pair of genes is correlated above the threshold in this experiment."
              : "Two genes are joined when their Pearson correlation is above 0.6."}
          </p>
        </section>
      )}
      {isFetching && !correlation && (
        <div className="mt-6 h-64 animate-pulse rounded-xl bg-border/40" />
      )}
      {correlation && correlation.missingGeneIds.length > 0 && (
        <section className="mt-6 rounded-xl border border-border bg-surface px-6 py-4">
          <p className="text-sm font-semibold text-muted">
            {correlation.missingGeneIds.length}{" "}
            {correlation.missingGeneIds.length === 1
              ? "gene has"
              : "genes have"}{" "}
            no data in this experiment
          </p>
          <p className="mt-2 flex flex-wrap gap-3 text-sm font-medium text-primary">
            {correlation.missingGeneIds.map((geneId) => (
              <span key={geneId}>{geneId}</span>
            ))}
          </p>
        </section>
      )}
    </div>
  );
}
