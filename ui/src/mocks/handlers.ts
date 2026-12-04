import { http, HttpResponse } from "msw";

const taxa = [
  {
    id: 1,
    scientificName: "Pinus sylvestris",
    abbreviation: "pinsy",
    alias: "pinus-sylvestris",
    commonName: "Scots pine",
  },
  {
    id: 2,
    scientificName: "Picea abies",
    abbreviation: "picab",
    alias: "picea-abies",
    commonName: "Norway spruce",
  },
];

const assemblies = [
  {
    id: "pinsy-v2.0",
    version: "v2.0",
    versionName: null,
    published: true,
    publicationDate: "2023-06-15",
    doi: "10.1234/pinsy.v2",
    taxonAbbreviation: "pinsy",
  },
  {
    id: "picab-v1",
    version: "v1",
    versionName: null,
    published: true,
    publicationDate: "2022-03-01",
    doi: "10.1234/picab.v1",
    taxonAbbreviation: "picab",
  },
];

const annotations = [
  {
    id: "pinsy-Araport11",
    version: "Araport11",
    geneCount: 27655,
    isDefault: true,
    assemblyId: "pinsy-v2.0",
  },
  {
    id: "pinsy-TAIR10",
    version: "TAIR10",
    geneCount: 28775,
    isDefault: false,
    assemblyId: "pinsy-v2.0",
  },
  {
    id: "picab-v1-default",
    version: "v1",
    geneCount: 42100,
    isDefault: true,
    assemblyId: "picab-v1",
  },
];

export const handlers = [
  http.get("http://localhost:8000/api/v2/blast/databases", () =>
    HttpResponse.json({
      databases: [
        {
          id: "picab-v2.0-cds",
          name: "Coding sequences",
          sequenceType: "cds",
          moleculeType: "nucl",
          taxonScientificName: "Picea abies",
        },
        {
          id: "picab-v2.0-protein",
          name: "Proteins",
          sequenceType: "protein",
          moleculeType: "prot",
          taxonScientificName: "Picea abies",
        },
      ],
    })
  ),

  http.post("http://localhost:8000/api/v2/blast", () =>
    HttpResponse.json({ jobId: "11111111-1111-1111-1111-111111111111" })
  ),

  http.get("http://localhost:8000/api/v2/blast/poll/:jobId", () =>
    HttpResponse.json({ status: "PENDING" })
  ),

  http.post("http://localhost:8000/api/v2/accounts", () =>
    HttpResponse.json({ accountId: "0000111122223333" }, { status: 201 })
  ),

  http.get("http://localhost:8000/api/v2/accounts/me", () =>
    HttpResponse.json(null)
  ),

  http.post("http://localhost:8000/api/v2/lists", () =>
    HttpResponse.json({ listId: "fake-list-123" })
  ),

  http.get("http://localhost:8000/api/v2/lists", () =>
    HttpResponse.json({
      lists: [
        {
          listId: "abc-123",
          name: "Test list",
          description: "Example list for development",
          annotationId: "arath-Araport11",
          taxonName: "Arabidopsis thaliana",
          createdAt: "2026-04-14T12:00:00",
          geneCount: 12,
        },
      ],
    })
  ),

  http.get("http://localhost:8000/api/v2/lists/:listId", ({ params }) => {
    return HttpResponse.json({
      listId: params.listId,
      name: "My fetched list",
      description: null,
      annotationId: "arath-Araport11",
      taxonName: "Arabidopsis thaliana",
      createdAt: "2026-04-14 12:00:00",
      geneCount: 0,
      memberGeneIds: [],
    });
  }),

  http.post(
    "http://localhost:8000/api/v2/genes/lookup",
    async ({ request }) => {
      const body = (await request.json()) as { geneIds: string[] };
      const fixtures: Record<string, { name: string; description: string }> = {
        AT1G01010: { name: "GENE1", description: "First gene" },
        AT1G01020: { name: "GENE2", description: "Second gene" },
      };
      const found = body.geneIds.flatMap((id) =>
        fixtures[id] ? [{ geneId: id, ...fixtures[id] }] : []
      );
      const notFound = body.geneIds.filter((id) => !fixtures[id]);
      return HttpResponse.json({ found, notFound });
    }
  ),

  http.get(
    "http://localhost:8000/api/v2/genes/:annotationId/:geneId/go-terms",
    ({ params }) => {
      const fixtures: Record<
        string,
        { id: string; name: string; namespace: string }[]
      > = {
        AT1G01010: [
          {
            id: "GO:0006355",
            name: "regulation of DNA-templated transcription",
            namespace: "biological_process",
          },
          {
            id: "GO:0003700",
            name: "DNA-binding transcription factor activity",
            namespace: "molecular_function",
          },
          {
            id: "GO:0005634",
            name: "nucleus",
            namespace: "cellular_component",
          },
        ],
      };
      const geneId = params.geneId as string;
      return HttpResponse.json(fixtures[geneId] ?? []);
    }
  ),

  http.get(
    "http://localhost:8000/api/v2/genes/:annotationId/:geneId/sequences",
    ({ params }) =>
      HttpResponse.json({
        geneId: params.geneId as string,
        transcriptId: `${params.geneId}.1`,
        cds: "ATGGATAATGAAGGCAATATCATC",
        transcript: "ATGGATAATGAAGGCAATATCATCAATGAT",
        protein: "MDNEGNII",
      })
  ),

  http.get(
    "http://localhost:8000/api/v2/genes/:annotationId/:geneId/arabidopsis-hit",
    () =>
      HttpResponse.json({
        geneId: "AT5G59090",
        name: "SBT4.12",
        description: "subtilase 4.12",
        evalue: 2.77e-188,
        bitscore: 553.0,
      })
  ),

  http.get(
    "http://localhost:8000/api/v2/genes/:annotationId/:geneId",
    ({ params }) => {
      const fixtures: Record<
        string,
        {
          name: string;
          description: string;
          chromosome: string;
          startPosition: number;
          endPosition: number;
          strand: string;
        }
      > = {
        AT1G01010: {
          name: "GENE1",
          description: "First gene",
          chromosome: "Chr1",
          startPosition: 3631,
          endPosition: 5899,
          strand: "+",
        },
        AT1G01020: {
          name: "GENE2",
          description: "Second gene",
          chromosome: "Chr1",
          startPosition: 6788,
          endPosition: 9130,
          strand: "-",
        },
      };
      const geneId = params.geneId as string;
      const fixture = fixtures[geneId];
      if (!fixture) {
        return HttpResponse.json({ detail: "Gene not found" }, { status: 404 });
      }
      return HttpResponse.json({ geneId, ...fixture });
    }
  ),

  http.get(
    "http://localhost:8000/api/v2/annotations/:annotationId/experiments",
    () => {
      return HttpResponse.json({
        experiments: [
          {
            id: "picab-v2.0-cold-roots",
            name: "Picab Cold Roots",
            description: "Effect of cold stress on roots",
            unit: "tpm",
            sampleCount: 2,
          },
        ],
      });
    }
  ),

  http.post(
    "http://localhost:8000/api/v2/experiments/:experimentId/expression",
    async ({ params, request }) => {
      const body = (await request.json()) as { geneIds: string[] };
      const fixtures: Record<string, number[]> = {
        PA_chr01_G000102: [0, 10],
      };
      const geneIds = body.geneIds.filter((id) => fixtures[id]);
      return HttpResponse.json({
        experimentId: params.experimentId,
        unit: "tpm",
        samples: [
          { id: "control-1", group: 1, order: 1 },
          { id: "cold-1", group: 2, order: 2 },
        ],
        geneIds,
        values: geneIds.map((id) => fixtures[id]),
        missingGeneIds: body.geneIds.filter((id) => !fixtures[id]),
      });
    }
  ),

  http.post(
    "http://localhost:8000/api/v2/experiments/:experimentId/correlation",
    async ({ params, request }) => {
      const body = (await request.json()) as { geneIds: string[] };
      const withData = ["PA_chr01_G000102", "PA_chr01_G000106"];
      const geneIds = body.geneIds.filter((id) => withData.includes(id));
      return HttpResponse.json({
        experimentId: params.experimentId,
        geneIds,
        missingGeneIds: body.geneIds.filter((id) => !withData.includes(id)),
        correlationValues:
          geneIds.length === 2
            ? [{ genePair: [geneIds[0], geneIds[1]], correlation: 0.92 }]
            : [],
      });
    }
  ),

  http.get("http://localhost:8000/api/v2/taxa", ({ request }) => {
    const abbreviation = new URL(request.url).searchParams.get("abbreviation");
    const filtered = abbreviation
      ? taxa.filter((t) => t.abbreviation === abbreviation)
      : taxa;
    return HttpResponse.json({ taxa: filtered });
  }),

  http.get("http://localhost:8000/api/v2/assemblies", ({ request }) => {
    const taxon = new URL(request.url).searchParams.get("taxon");
    const filtered = taxon
      ? assemblies.filter((a) => a.taxonAbbreviation === taxon)
      : assemblies;
    return HttpResponse.json({ assemblies: filtered });
  }),

  http.get("http://localhost:8000/api/v2/annotations", ({ request }) => {
    const url = new URL(request.url);
    const taxon = url.searchParams.get("taxon");
    const assembly = url.searchParams.get("assembly");
    if (taxon && assembly) {
      return HttpResponse.json(
        { detail: "Specify either 'assembly' or 'taxon', not both" },
        { status: 400 }
      );
    }
    let filtered = annotations;
    if (assembly) {
      filtered = filtered.filter((n) => n.assemblyId === assembly);
    } else if (taxon) {
      const assemblyIds = assemblies
        .filter((a) => a.taxonAbbreviation === taxon)
        .map((a) => a.id);
      filtered = filtered.filter((n) => assemblyIds.includes(n.assemblyId));
    }
    return HttpResponse.json({ annotations: filtered });
  }),
];
