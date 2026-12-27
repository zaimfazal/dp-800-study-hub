/* Lessons: Domain 3 — Implement AI capabilities in database solutions */
(function () {
  const L = window.DP.lessons;
  const R = String.raw;

  L.push({
    id: "l15", domain: 3, title: "External models & generating embeddings", minutes: 36,
    module: "models", tags: ["external model", "embedding", "ai_generate_embeddings", "managed identity", "token"],
    hook: "An external model is the database’s named, secured pointer to an AI endpoint. Once it exists, T-SQL can turn text into vectors without knowing a URL or key.",
    body: [
      { h: "What an embedding is — and why SQL stores it", p: "An embedding is a vector of floating-point numbers produced by a model that captures the meaning of text. Similar meanings land near each other, so a query vector can find related rows by distance instead of matching words. Embeddings are only comparable when they come from the **same model**: dimensions and vector space differ between models.", ul: [
        "Store a vector in a `VECTOR(n)` column where `n` matches the model’s output dimensions (for example `VECTOR(1536)` for `text-embedding-3-small`).",
        "Storage: `float32` is the default and supports up to **1,998** dimensions. `float16` (preview) supports up to **3,996** dimensions but is not indexable. Each 1,536-dimension float32 vector is about 6 KB — plan storage and memory.",
        "Normalize vectors when mixing sources or when the model does not normalize, so cosine and dot-product scores behave consistently: `VECTOR_NORMALIZE(v, 'norm2')` (also `'norm1'`, `'norminf'`). `VECTOR_NORM(v, 'norm2')` gives the magnitude and `VECTORPROPERTY(v, 'Dimensions')` inspects metadata.",
        "Embed what you will search: product descriptions, document chunks, FAQs. Embedding a long mixed-purpose blob blurs the signal."
      ]},
      { h: "Create the credential and the external model", p: "The AI endpoint is wrapped by a **database scoped credential**, then referenced by a **database scoped external model** (`CREATE EXTERNAL MODEL` / `ALTER EXTERNAL MODEL`). The model object defines endpoint, API format, model type, model name and optional parameters; it does not call the model until an AI function uses it.", label: "Database-scoped credential (managed identity) + external model", code: R`-- 1. Preferred: passwordless managed identity of the Azure SQL logical server
CREATE DATABASE SCOPED CREDENTIAL [https://my-ai.cognitiveservices.azure.com]
WITH IDENTITY = 'Managed Identity',
     SECRET = '{"resourceid":"https://cognitiveservices.azure.com"}';

-- 2. Grant the identity "Cognitive Services OpenAI User" on the Azure OpenAI resource

CREATE EXTERNAL MODEL EmbeddingModel
WITH (
    LOCATION   = 'https://my-ai.cognitiveservices.azure.com/openai/deployments/text-embedding-3-small/embeddings?api-version=2024-10-21',
    API_FORMAT = 'Azure OpenAI',
    MODEL_TYPE = EMBEDDINGS,
    MODEL      = 'text-embedding-3-small',
    CREDENTIAL = [https://my-ai.cognitiveservices.azure.com],
    PARAMETERS = '{"dimensions":1536}'
);`},
      { table: {
        head: ["Credential identity", "How it authenticates", "When to use it"],
        rows: [
          ["`Managed Identity`", "The Azure resource’s Microsoft Entra identity — no secret in T-SQL", "Preferred for Azure SQL Database; grant the AI resource role `Cognitive Services OpenAI User`"],
          ["`HTTPEndpointHeaders`", "API key sent in request headers (`SECRET = '{\"api-key\":\"...\"}'`)", "Only when managed identity is unavailable; rotate keys and never hardcode them in scripts checked into Git"],
          ["`Shared Access Signature`", "SAS token (for storage endpoints)", "External data access, not OpenAI model calls"]
        ]
      }},
      { note: { tone: "exam", title: "Permission to call out", text: "Users or roles that call AI functions or `sp_invoke_external_rest_endpoint` need `GRANT EXECUTE ANY EXTERNAL ENDPOINT TO [role];` on top of permissions on the model/table. For model providers make sure the database principal is allowed by the authenticated identity." } },
      { h: "Shapes, tokens and cost", ul: [
        "**Tokens** are word pieces. Models limit input tokens; cost scales with tokens sent and received. Chunking, trimming retrieved context, and limiting output (`max_tokens`) all control cost.",
        "**Chat vs embedding models:** chat/completion models produce text (used for generation in RAG); embedding models produce vectors. `MODEL_TYPE = EMBEDDINGS` marks the external model for embedding use.",
        "**Structured output** (for example JSON) is easier for T-SQL to parse (`JSON_VALUE`). Check that the chosen model supports the format you need.",
        "**Larger models** reason better but cost more and add latency. Embedding models are usually small and cheap; use stronger chat models only where answer quality demands it."
      ]},
      { label: "Generate and store embeddings across the table", code: R`CREATE TABLE dbo.Products (
    ProductID   int PRIMARY KEY,
    Name        nvarchar(100),
    Description nvarchar(max),
    DescriptionVector VECTOR(1536) NOT NULL
);

-- One call per row; the vector comes back ready to store
INSERT INTO dbo.Products (ProductID, Name, Description, DescriptionVector)
SELECT ProductID, Name, Description,
       AI_GENERATE_EMBEDDINGS(Description USE MODEL EmbeddingModel)
FROM staging.Products;`},
      { h: "Where models and AI functions run", table: {
        head: ["Capability", "What it does"],
        rows: [
          ["`AI_GENERATE_EMBEDDINGS(text USE MODEL model)`", "Returns a vector for each input text — used in SELECT/UPDATE to backfill or refresh embeddings"],
          ["`AI_GENERATE_CHUNKS(SOURCE = col, CHUNK_TYPE = FIXED, CHUNK_SIZE = n, OVERLAP = m)`", "Table-valued function that splits long text into rows for focused embeddings"],
          ["`CREATE / ALTER / DROP EXTERNAL MODEL`", "Manage the reusable endpoint definition like any other schema object"],
          ["`AI_GENERATE_RESPONSE` (SQL Server 2025 / Azure SQL preview)", "Generate a text response from a chat model via an external model — an alternative to calling the REST endpoint yourself; always verify what your exam environment supports"]
        ]
      }},
      { note: { tone: "trap", title: "Create the model ≠ pay for a call", text: "`CREATE EXTERNAL MODEL` only stores metadata. Cost and latency begin when `AI_GENERATE_EMBEDDINGS` runs, which happens per row. Backfill in batches and avoid re-embedding unchanged text. Also: an Azure AI Foundry project endpoint (`*.services.ai.azure.com`) and an Azure OpenAI endpoint (`*.openai.azure.com` / `*.cognitiveservices.azure.com`) are not interchangeable for the LOCATION URL." } }
    ],
    traps: [
      { t: "Mixing embedding models", d: "Vectors from different models live in different spaces. Re-embed the corpus when changing the embedding model; never compare old and new vectors." },
      { t: "Hardcoding API keys in T-SQL", d: "Prefer managed identity. If a key is required, put it in the database scoped credential (ideally sourced from Key Vault) — never in the query text or source control." },
      { t: "Wrong permissions error", d: "Missing `EXECUTE ANY EXTERNAL ENDPOINT` (or the AI role assignment on the Azure OpenAI resource) produces 401/403-style failures even when the model object is correct." },
      { t: "`VECTOR(1536)` for a 3072-dimension model", d: "Column dimensions must equal the model output. Changing a model’s `dimensions` parameter changes the required column." }
    ],
    checklist: ["Explain what an embedding is and what makes two vectors comparable", "Create a database scoped credential and external model", "Generate and store embeddings with AI_GENERATE_EMBEDDINGS", "Describe tokens, model size, latency and cost trade-offs"]
  });

  L.push({
    id: "l16", domain: 3, title: "Chunking & keeping embeddings fresh", minutes: 30,
    module: "models", tags: ["chunking", "ai_generate_chunks", "triggers", "change tracking", "cdc", "change event streaming", "maintenance"], lab: { hash: "#/lab/vector", label: "Try the Vector Arena" },
    hook: "Good retrieval starts before any query: split long text into focused chunks, then pick a maintenance pattern that matches how fresh — and how expensive — embeddings need to be.",
    body: [
      { h: "Chunking: focused pieces retrieve better", p: "Embedding a whole manual into one vector blurs many topics together, so the nearest match may be only loosely related. Chunking divides long text into smaller spans, each stored as a row with its own vector and a pointer back to the parent document.", ul: [
        "`AI_GENERATE_CHUNKS(SOURCE = description, CHUNK_TYPE = FIXED, CHUNK_SIZE = 500)` is a table-valued function: use it with `CROSS APPLY` to turn one row into many chunks.",
        "`CHUNK_SIZE` controls maximum chunk length; `OVERLAP` repeats a tail of one chunk at the start of the next so a sentence split at a boundary is still represented (0–50% range on `OVERLAP`; use 10–20% as a starting point).",
        "**Fixed-size** chunking is simple and predictable; splitting on logical boundaries (headings, paragraphs) keeps each chunk about one idea. Whichever you choose, chunking rules belong in the T-SQL load process so you can change them without touching application code.",
        "Store `ParentID` and `ChunkIndex` next to `ChunkText` and `Embedding` so answers can cite the source and reassemble adjacent chunks."
      ]},
      { label: "Chunk, embed, and store in a chunks table", code: R`CREATE TABLE dbo.DocumentChunks (
    ChunkID   bigint IDENTITY(1,1) PRIMARY KEY,
    DocumentID int NOT NULL,
    ChunkIndex int NOT NULL,
    ChunkText nvarchar(2000) NOT NULL,
    Embedding  VECTOR(1536) NOT NULL
);

INSERT INTO dbo.DocumentChunks (DocumentID, ChunkIndex, ChunkText, Embedding)
SELECT d.DocumentID,
       ROW_NUMBER() OVER (PARTITION BY d.DocumentID ORDER BY (SELECT NULL)) - 1,
       c.chunk,
       AI_GENERATE_EMBEDDINGS(c.chunk USE MODEL EmbeddingModel)
FROM dbo.Documents AS d
CROSS APPLY AI_GENERATE_CHUNKS(
    SOURCE = d.Description,
    CHUNK_TYPE = FIXED,
    CHUNK_SIZE = 500,
    OVERLAP = 50
) AS c;`},
      { note: { tone: "exam", title: "Preview feature syntax", text: "`AI_GENERATE_CHUNKS` requires database compatibility level **170** and is a preview capability. The concept it tests is stable: chunk size trades context against focus and noise; overlap protects facts split across boundaries; every chunk becomes its own embedding row." } },
      { h: "Embedding maintenance: six ways to stay in sync", p: "Embeddings are a cache of source text. When the text changes, they drift. There is no single right answer — the exam asks you to trade freshness, write-path cost, database load and operational complexity.", table: {
        head: ["Approach", "How it works", "Latency", "Best fit / watch out"],
        rows: [
          ["Table trigger", "An AFTER INSERT/UPDATE trigger marks the row for re-embedding, or regenerates synchronously", "Immediate", "Simple and always fresh, but adds latency/cost to every write and runs inside the transaction. Long external calls inside a trigger are risky — prefer marking a dirty flag."],
          ["Change Tracking", "Lightweight record of which rows changed; a background job reads `CHANGETABLE` in batches and re-embeds", "Seconds–minutes", "Low overhead and simple; only tells you a row changed (no before values). Needs a primary key."],
          ["Change Data Capture (CDC)", "Captures full before/after row images in change tables; a downstream process re-embeds asynchronously", "Seconds–minutes", "High-volume or audit-style workloads. Heavier than Change Tracking; requires `db_owner`-level setup; change tables need retention/cleanup."],
          ["Azure Functions SQL trigger", "Function fires per change batch; SQL trigger binding reads Change Tracking under the hood", "Near real time", "Serverless work outside the database; defaults: batch 100, poll 1,000 ms, 1,000 pending changes per worker. The function needs Change Tracking read plus schema/table creation permissions (`az_func`)."],
          ["Azure Logic Apps", "Low-code workflow polls for changed rows and calls the embedding service", "Minutes", "Simple orchestration across SaaS and Azure; not for very high volume or strict latency."],
          ["Change Event Streaming (CES)", "Streams DML changes as events to Azure Event Hubs (CloudEvents) near real time", "Near real time", "Decoupled fan-out to multiple consumers without polling; preview. Event Hubs is the available target (Kafka supported; AMQP deprecated)."],
          ["Microsoft Foundry", "Manages and evaluates the models that generate embeddings", "Depends on integration", "Model lifecycle, evaluation and deployment — complements the change-detection patterns rather than replacing them."]
        ]
      }},
      { h: "Choosing by scenario", flow: [{ t: "Row changes often, report is read within the same transaction?", tone: "cobalt" }, { t: "Trigger flag", tone: "hot" }, { t: "Batch job can lag a minute?", tone: "cobalt" }, { t: "Change Tracking + Function", tone: "hot" }, { t: "Millions of writes, many consumers?", tone: "cobalt" }, { t: "CDC / Change Event Streaming", tone: "lime" }] },
      { h: "Operational guardrails", ul: [
        "Re-embed only when the **text** changed — not when price or stock changes. Keep embedding-worthy columns separate from frequently updated ones, or compare the old and new text.",
        "Batch API calls; AI endpoints are rate-limited (HTTP 429). Throttle workers and retry with backoff.",
        "Model upgrades require a full re-embed of the corpus into a new column/table. The cleanest pattern is side-by-side: new column `EmbeddingV2`, backfill, validate, switch reads, then drop the old column.",
        "Monitor backlog (rows awaiting embedding), failures and cost. Change Tracking cleanup and CDC retention decide how long a failed job can recover old changes."
      ]},
      { note: { tone: "trap", title: "Synchronous triggers vs external calls", text: "If an embedding call fails inside a trigger, the whole source write can fail or slow down. For production, the trigger should record the key in a queue/dirty table; a background worker performs the AI call and updates the embedding." } }
    ],
    traps: [
      { t: "One embedding for a whole document", d: "Long documents produce muddy vectors. Chunk first, then embed each chunk." },
      { t: "Change Tracking gives old values", d: "It only identifies changed rows. Use CDC if you need before/after values." },
      { t: "Functions SQL trigger is push-based", d: "Under the hood it polls Change Tracking. It is more responsive than a scheduled job but still built on CT." },
      { t: "Re-embed everything on every schedule", d: "A full re-embed of an unchanged corpus is pure cost and load. Track keys of changed rows." }
    ],
    checklist: ["Write a CROSS APPLY AI_GENERATE_CHUNKS pipeline", "Choose a maintenance mechanism for latency, volume and write-path cost", "Explain trigger, Change Tracking, CDC, Functions trigger, Logic Apps, CES and Foundry roles"]
  });

  L.push({
    id: "l17", domain: 3, title: "Vector search: exact, approximate & indexes", minutes: 42,
    module: "search", tags: ["vector_search", "vector_distance", "diskann", "cosine", "dot product", "euclidean", "recall"], lab: { hash: "#/lab/vector", label: "Open the Vector Arena" },
    hook: "Exact search checks every vector and never misses. Approximate search uses a DiskANN graph index to look at a subset and returns fast, close results. The exam wants you to know when each is right.",
    body: [
      { h: "Three distance metrics", table: {
        head: ["Metric", "Measures", "Best for", "Range / notes"],
        rows: [
          ["`'cosine'`", "Angle between vectors, ignoring magnitude", "Text embeddings; default choice for semantic similarity", "Distance 0 = identical direction, 2 = opposite; each vector is normalized internally, so raw length does not matter"],
          ["`'euclidean'`", "Straight-line distance", "Coordinates, sensor values, image features where magnitude matters", "0 = identical, grows with magnitude; sensitive to vector length"],
          ["`'dot'`", "Dot product similarity (returned as a distance for ordering)", "Normalized vectors where speed matters (fewer operations)", "Only meaningful on comparable magnitudes — normalize first"]
        ]
      }},
      { p: "All three accept two `VECTOR(n)` values with the same dimensions and return a `float` where **smaller means closer** for ordering. Mismatched dimensions or the wrong data type raise an error — inspect with `VECTORPROPERTY(v, 'Dimensions')`.", label: "Exact search with VECTOR_DISTANCE", code: R`DECLARE @query VECTOR(1536) = AI_GENERATE_EMBEDDINGS('lightweight boots for wet trails' USE MODEL EmbeddingModel);

SELECT TOP (5)
       p.ProductID,
       p.Name,
       VECTOR_DISTANCE('cosine', @query, p.DescriptionVector) AS Distance
FROM dbo.Products AS p
ORDER BY Distance;`},
      { h: "Exact vs approximate: the core trade-off", cols: [
        { h: "Exact nearest neighbor (ENN)", p: "`VECTOR_DISTANCE(...)` computes the distance to **every qualifying row** and sorts. Guarantees the true nearest neighbors. Good under ~50,000 vectors, or when a WHERE clause shrinks candidates to a small set, and when accuracy cannot be compromised.", tone: "cobalt" },
        { h: "Approximate nearest neighbor (ANN)", p: "`VECTOR_SEARCH(...)` with a vector index uses a **DiskANN** graph to visit a promising subset of vectors. Sub-linear, handles hundreds of thousands to millions of vectors, but may miss some true nearest neighbors — measure **recall@k** and tune.", tone: "good" }
      ]},
      { label: "Create the DiskANN index and search approximately", code: R`CREATE VECTOR INDEX idx_Products_DescriptionVector
ON dbo.Products(DescriptionVector)
WITH (METRIC = 'cosine', TYPE = 'DiskANN');

DECLARE @query VECTOR(1536) = AI_GENERATE_EMBEDDINGS('lightweight boots for wet trails' USE MODEL EmbeddingModel);

SELECT t.ProductID, t.Name, s.distance
FROM VECTOR_SEARCH(
    TABLE      = dbo.Products AS t,
    COLUMN     = DescriptionVector,
    SIMILAR_TO = @query,
    METRIC     = 'cosine',
    TOP_N      = 10
) AS s
ORDER BY s.distance;`},
      { h: "Index rules and the fallback", ul: [
        "Without a vector index, `VECTOR_SEARCH` falls back to **exact search** and raises a warning — results are still correct, just slower. (Note: exact search there still uses `VECTOR_SEARCH`; the function is not limited to indexed tables.)",
        "The metric in `VECTOR_SEARCH` must match the index metric or it cannot use the index.",
        "A DiskANN index needs a **single vector column** on a base table with a **clustered integer primary key** (no other indexes on the table), and at least **100 non-NULL vector rows** (the preview limit is 100; check current docs for GA changes).",
        "While an index exists the table is read-only for definition changes: adding or altering a vector index requires `ALTER DATABASE ... SET ALLOW_STALE_VECTOR_INDEX = ON` (preview) or dropping the index first. Plan index-creation steps around deployments.",
        "`TOP_N` is the k you retrieve. Bigger k improves recall, costs more; over-fetch (for example `TOP_N = 50` then keep 10) when applying post-filters."
      ]},
      { h: "Post-filtering trap", p: "`VECTOR_SEARCH` applies `WHERE` clauses **after** it returns the `TOP_N` nearest vectors. If the top 10 are all in category 5 and you filter to category 7, you may get few or zero rows even though matching category 7 vectors exist further down.", ul: [
        "**Over-fetch:** request a larger `TOP_N` and filter outside, then take the rows you need.",
        "**Pre-filter:** compute exact `VECTOR_DISTANCE` inside a CTE over the filtered subset when the filter is selective and the subset is small.",
        "**Partition by filter:** keep separate vector indexes/tables per tenant or category when filters are always mandatory.",
        "Secondary filters inside `VECTOR_SEARCH` should be expressed as a query over the returned result set (join back to the table) so the optimizer does not assume pre-filtering."
      ]},
      { label: "Over-fetch, then filter", code: R`SELECT TOP (10) r.ProductID, r.Name, r.CategoryID, r.distance
FROM VECTOR_SEARCH(
    TABLE = dbo.Products AS t,
    COLUMN = DescriptionVector,
    SIMILAR_TO = @query,
    METRIC = 'cosine',
    TOP_N = 50                 -- over-fetch for post-filtering
) AS r
WHERE r.CategoryID = 7
ORDER BY r.distance;`},
      { h: "Functions in the vector toolbox", table: {
        head: ["Function", "Purpose"],
        rows: [
          ["`VECTOR_DISTANCE(metric, v1, v2)`", "Exact pairwise distance for one vector pair — use in ORDER BY, WHERE thresholds, or joins over small sets"],
          ["`VECTOR_SEARCH(TABLE, COLUMN, SIMILAR_TO, METRIC, TOP_N)`", "Approximate top-N retrieval; returns source columns plus `distance`"],
          ["`VECTOR_NORMALIZE(v, 'norm2')`, `VECTOR_NORM(v, 'norm2')`", "Scale to unit length / read the magnitude"],
          ["`VECTORPROPERTY(v, 'Dimensions' | 'BaseType')`", "Metadata checks for validation and troubleshooting"]
        ]
      }},
      { note: { tone: "exam", title: "Choosing the search", text: "Small table (<50k) or strict accuracy → `VECTOR_DISTANCE` exact. Large table, low latency, approximate acceptable → DiskANN + `VECTOR_SEARCH`. Selective WHERE filter → exact search over the filtered set or over-fetch the ANN results." } }
    ],
    traps: [
      { t: "VECTOR_SEARCH pre-filters WHERE", d: "It post-filters after TOP_N. Use over-fetch or exact search on the filtered subset." },
      { t: "ANN returns exact answers", d: "Approximate means it can miss true nearest neighbors. Measure recall and tune TOP_N/index." },
      { t: "An index fixes everything", d: "No index → VECTOR_SEARCH falls back to exact search with a warning. Metric mismatch → index is ignored." },
      { t: "Euclidean for text", d: "Cosine is the usual metric for text embeddings. Euclidean is sensitive to magnitude; dot needs normalized vectors." }
    ],
    checklist: ["Compare cosine, euclidean and dot metrics", "Write exact VECTOR_DISTANCE and approximate VECTOR_SEARCH queries", "Create a DiskANN index and state its requirements", "Fix post-filtering with over-fetch or pre-filter exact search"]
  });

  L.push({
    id: "l18", domain: 3, title: "Full-text search & hybrid RRF", minutes: 40,
    module: "search", tags: ["full-text", "contains", "freetext", "bm25", "hybrid search", "rrf", "precision", "recall"], lab: { hash: "#/lab/hybrid", label: "Open the Hybrid Lab" },
    hook: "Full-text search finds the words in the query. Vector search finds the meaning. Run both and fuse their ranks with Reciprocal Rank Fusion, and users stop having to guess which one they needed.",
    body: [
      { h: "Full-text search: keywords and BM25", p: "A **full-text index** makes word-based searching fast. SQL Server tokenizes text (breaking on spaces and punctuation, removing stop words) and ranks matches with **BM25**. A table can have one full-text index, which needs a unique, non-nullable key column.", ul: [
        "`CONTAINS(col, 'mountain')` / `CONTAINSTABLE(table, col, 'NEAR((mountain, bike))')` — precise word, prefix (`'mount*'`), inflection, or proximity searches; the table-valued version returns a `RANK` for ordering.",
        "`FREETEXT(col, 'riding bikes')` / `FREETEXTTABLE(table, col, 'riding bikes')` — looser meaning-based search that automatically handles inflectional forms (`ride`, `rides`, `biking`).",
        "Full-text excels at **exact identifiers, SKUs, model numbers and names** — terms an embedding blurs away. It struggles when the user does not know the right word (“something to keep drinks cold” vs “portable cooler”)."
      ]},
      { code: R`CREATE FULLTEXT CATALOG ProductCatalog AS DEFAULT;
CREATE FULLTEXT INDEX ON dbo.Products (Name, Description)
    KEY INDEX PK_Products                -- unique, non-nullable single-column key
    ON ProductCatalog
    WITH CHANGE_TRACKING AUTO;

-- Precise term/proximity search with ranking
SELECT p.ProductID, p.Name, ft.RANK
FROM dbo.Products AS p
INNER JOIN CONTAINSTABLE(dbo.Products, Description, 'NEAR((mountain, bike))') AS ft
    ON p.ProductID = ft.[KEY]
ORDER BY ft.RANK DESC;

-- Loose keyword search (handles ride / rides / riding)
SELECT p.ProductID, p.Name, ft.RANK
FROM dbo.Products AS p
INNER JOIN FREETEXTTABLE(dbo.Products, Description, 'riding bikes') AS ft
    ON p.ProductID = ft.[KEY]
ORDER BY ft.RANK DESC;`},
      { h: "Vector search: concepts", p: "Vectors (l17) match meaning across vocabulary differences. “Lightweight trail shoes for wet weather” can retrieve a “waterproof hiking boot” even with no shared words. Vectors are weaker on exact codes and can drift toward broadly similar items.", label: "Two ranked lists, same intent", code: R`-- List A: keyword ranks
SELECT p.ProductID, ft.RANK AS keyword_rank
FROM dbo.Products AS p
INNER JOIN FREETEXTTABLE(dbo.Products, Description, @searchText) AS ft
    ON p.ProductID = ft.[KEY];

-- List B: vector ranks (exact scoring shown for clarity)
SELECT p.ProductID, VECTOR_DISTANCE('cosine', @queryVector, p.DescriptionVector) AS distance
FROM dbo.Products AS p
ORDER BY distance
OFFSET 0 ROWS FETCH NEXT 50 ROWS ONLY;`},
      { h: "Reciprocal Rank Fusion (RRF)", p: "RRF merges two or more ranked lists using only each item’s **rank**, never its raw score. BM25 scores and cosine distances live on different scales, so summing them would let one source dominate. Ranks are comparable; scores are not.", flowRow: true, flow: [{ t: "Full-text list: rank each item", tone: "cobalt" }, { t: "Vector list: rank each item", tone: "cobalt" }, { t: "RRF score = Σ 1 / (k + rank)", tone: "hot" }, { t: "Sum contributions for items in both lists", tone: "hot" }, { t: "Sort by combined score DESC", tone: "lime" }] },
      { label: "The formula", code: R`RRF score(item) = Σ over each list containing the item: 1 / (k + rank)

k = 60 (established default; larger k flattens the influence of top ranks)
rank = position in that list (1 = best)

Item at full-text #1 and vector #3:  1/61 + 1/63 ≈ 0.0164 + 0.0159 = 0.0323
Item at vector #1 only:              1/61           ≈ 0.0164
-> the item in BOTH lists wins.`},
      { note: { tone: "exam", title: "Why RRF is the answer", text: "An item ranked #1 in both lists beats an item ranked #1 in only one. No normalization step is needed, neither source dominates, and you can add a third ranked source without rescaling. If you need to weight one source, multiply its contribution (for example `weight / (k + rank)`)." } },
      { label: "RRF in T-SQL", code: R`WITH KeywordHits AS (
    SELECT p.ProductID,
           ROW_NUMBER() OVER (ORDER BY ft.RANK DESC) AS rnk
    FROM dbo.Products AS p
    INNER JOIN FREETEXTTABLE(dbo.Products, Description, @searchText) AS ft
        ON p.ProductID = ft.[KEY]
),
VectorHits AS (
    SELECT p.ProductID,
           ROW_NUMBER() OVER (ORDER BY VECTOR_DISTANCE('cosine', @queryVector, p.DescriptionVector)) AS rnk
    FROM dbo.Products AS p
)
SELECT p.ProductID, p.Name,
       ISNULL(1.0 / (60 + k.rnk), 0) + ISNULL(1.0 / (60 + v.rnk), 0) AS rrf_score,
       k.rnk AS keyword_rank,
       v.rnk AS vector_rank
FROM dbo.Products AS p
LEFT JOIN KeywordHits AS k ON k.ProductID = p.ProductID
LEFT JOIN VectorHits  AS v ON v.ProductID = p.ProductID
WHERE k.rnk IS NOT NULL OR v.rnk IS NOT NULL
ORDER BY rrf_score DESC;`},
      { h: "Evaluating search quality", table: {
        head: ["Metric", "Question it answers", "Note"],
        rows: [
          ["Precision", "Of the results returned, how many are relevant?", "Full-text-only tends to be precise and narrow"],
          ["Recall", "Of all relevant items in the database, how many did we return?", "Vector and hybrid search typically raise recall"],
          ["MRR (Mean Reciprocal Rank)", "How high does the first relevant result appear?", "Average of 1/rank of the first relevant hit across test queries; rewards putting the best answer at #1"],
          ["Recall@k", "Did the true nearest neighbors appear in the top k?", "The key tuning metric for ANN vector indexes"]
        ]
      }},
      { cols: [
        { h: "Reach for full-text when…", p: "Users type exact names, part numbers, codes or quoted phrases. Fewer, highly precise results matter.", tone: "cobalt" },
        { h: "Reach for hybrid when…", p: "Queries mix IDs and natural language (“XR-500 portable cooler”) or users describe what they need in their own words. Merge ranks with RRF and evaluate against a labelled query set.", tone: "good" }
      ]}
    ],
    traps: [
      { t: "Adding raw BM25 scores to cosine distances", d: "The scales are unrelated. Fuse ranks with RRF (or normalize scores first)." },
      { t: "RRF needs score normalization", d: "It does not — that is one of its main advantages." },
      { t: "Full-text and vector are alternatives", d: "Hybrid runs both and fuses them: keyword precision plus semantic recall." },
      { t: "k = 60 is mandatory", d: "60 is the well-known default. k is tunable; larger k reduces the advantage of top ranks." }
    ],
    checklist: ["Write CONTAINS/FREETEXT and their table-valued ranked forms", "Explain BM25 ranking and the full-text index key requirement", "Describe RRF: formula, k=60, rank-based fusion", "Compute an RRF example and explain precision, recall, MRR and Recall@k"]
  });

  L.push({
    id: "l19", domain: 3, title: "RAG end to end in T-SQL", minutes: 46,
    module: "rag", tags: ["rag", "retrieval", "augmentation", "generation", "sp_invoke_external_rest_endpoint", "json_object", "for json", "grounding"], lab: { hash: "#/lab/rag", label: "Build the RAG pipeline" },
    hook: "Retrieval-Augmented Generation: find the right rows in your database, wrap them in a careful instruction, ask the model to answer only from that context, and return the answer with its sources.",
    body: [
      { h: "What RAG is — and when to use it", p: "RAG combines three steps: **Retrieval** (search your database for relevant content), **Augmentation** (place that content in the prompt as context), **Generation** (the LLM writes an answer grounded in the supplied data). The model never queries your database; your T-SQL query orchestrates the flow.", cols: [
        { h: "Use RAG when…", p: "Answers depend on private or fast-changing data (orders, policies, product docs), answers must cite sources, or privacy keeps data in your control. Adding AI then means modifying T-SQL rather than re-architecting the app.", tone: "good" },
        { h: "Don’t use RAG when…", p: "The question is general world knowledge, or a plain lookup/report answers it with fixed T-SQL. RAG adds latency, cost and an API dependency you should not pay when retrieval plus a simple SELECT suffices.", tone: "none" }
      ]},
      { h: "The pipeline, step by step", flow: [{ t: "User question", tone: "cobalt" }, { t: "Embed the question", tone: "hot" }, { t: "Retrieve top-k rows", tone: "hot" }, { t: "Format context as JSON", tone: "cobalt" }, { t: "Build messages prompt", tone: "cobalt" }, { t: "Call endpoint", tone: "violet" }, { t: "Parse & return answer", tone: "lime" }] },
      { table: {
        head: ["Step", "What T-SQL does", "Key details"],
        rows: [
          ["1. Retrieve", "Vector, full-text or hybrid search returns the top-k rows", "Small k (3–5) is usually plenty; more context costs tokens and adds noise. Return source keys for citations."],
          ["2. Format context", "`FOR JSON PATH` turns the retrieved rows into one JSON string", "`WITHOUT_ARRAY_WRAPPER` drops surrounding brackets for a single row; `INCLUDE_NULL_VALUES` keeps null fields visible; `ROOT('products')` wraps the array in a named property."],
          ["3. Build the prompt", "`JSON_OBJECT` / `JSON_ARRAY` compose the chat request", "Two messages: a `system` message with grounding instructions, and a `user` message with context + question."],
          ["4. Call the endpoint", "`sp_invoke_external_rest_endpoint` POSTs the payload", "Needs the URL, the database scoped credential name, `@payload`; returns a status code and `@response` OUTPUT. `@retry_count` retries transient failures."],
          ["5. Parse the answer", "`JSON_VALUE` pulls content from the response", "Chat completion content path: `$.result.choices[0].message.content`. Check the status code first."]
        ]
      }},
      { label: "Step 1 — retrieve and shape context as JSON", code: R`DECLARE @userQuestion nvarchar(1000) = N'Which pedals are compatible with the Mountain-500?';
DECLARE @queryVector VECTOR(1536) = AI_GENERATE_EMBEDDINGS(@userQuestion USE MODEL EmbeddingModel);
DECLARE @context nvarchar(max);

SELECT @context = (
    SELECT TOP (3)
           p.ProductID,
           p.Name,
           p.Description,
           s.distance
    FROM VECTOR_SEARCH(
        TABLE = dbo.Products AS t,
        COLUMN = DescriptionVector,
        SIMILAR_TO = @queryVector,
        METRIC = 'cosine',
        TOP_N = 3
    ) AS s
    ORDER BY s.distance
    FOR JSON PATH, ROOT('products'), INCLUDE_NULL_VALUES
);
-- @context: {"products":[{"ProductID":...,"Name":"...","Description":"...","distance":...}]}`},
      { h: "Prompt design: grounding is the point", ul: [
        "**System message** sets scope and honesty: “Answer using only the provided product information. If the information is insufficient, say so.” You can also set format (“be concise”, “answer in two sentences”).",
        "**User message** carries the retrieved context and the actual question, clearly separated.",
        "Without grounding, the model answers from training data — plausible but possibly outdated or wrong for your catalog.",
        "`temperature` 0–2: lower values (about **0.3–0.5**) give consistent, factual answers. Higher values add creativity you do not want for grounded support answers.",
        "`max_tokens` limits answer length. 500–1,000 is typical for product answers; it bounds cost and prevents runaway output.",
        "`JSON_OBJECT('role': 'system', 'content': @systemMessage)` builds each message object; `JSON_ARRAY(...)` builds the message list — no string concatenation of JSON."
      ]},
      { label: "Steps 3–5 — payload, REST call, parse", code: R`DECLARE @systemMessage nvarchar(max) = N'You are a customer service assistant for Adventure Works.
Answer questions using only the provided product information.
If the information is insufficient, say so. Be concise.';
DECLARE @userMessage nvarchar(max) = N'Product information: ' + @context
    + NCHAR(10) + NCHAR(10) + N'Customer question: ' + @userQuestion;

DECLARE @payload nvarchar(max) = JSON_OBJECT(
    'messages': JSON_ARRAY(
        JSON_OBJECT('role': 'system', 'content': @systemMessage),
        JSON_OBJECT('role': 'user',   'content': @userMessage)
    ),
    'max_tokens': 500,
    'temperature': 0.3
);

DECLARE @url nvarchar(400) = N'https://my-ai.openai.azure.com/openai/deployments/gpt-4o-mini/chat/completions?api-version=2024-10-21';
DECLARE @credentialName sysname = N'https://my-ai.openai.azure.com';
DECLARE @response nvarchar(max);
DECLARE @returnValue int;

EXECUTE @returnValue = sp_invoke_external_rest_endpoint
    @url = @url,
    @method = 'POST',
    @payload = @payload,
    @credential = @credentialName,
    @retry_count = 3,
    @response = @response OUTPUT;

IF @returnValue = 0
BEGIN
    SELECT @userQuestion AS Question,
           JSON_VALUE(@response, '$.result.choices[0].message.content') AS Answer;
END
ELSE
BEGIN
    DECLARE @errorMsg nvarchar(500) = N'API call failed with status ' + CAST(@returnValue AS nvarchar(10));
    THROW 50001, @errorMsg, 1;
END`},
      { h: "sp_invoke_external_rest_endpoint: the rules that get tested", table: {
        head: ["Item", "Behavior"],
        rows: [
          ["What it is", "A system stored procedure that makes outbound HTTPS REST calls from SQL"],
          ["Return value", "`0` for any 2xx response; otherwise the HTTP status code (for example 429 throttling, 401/403 auth failures, 400 bad request)"],
          ["Permission", "Caller needs `EXECUTE ANY EXTERNAL ENDPOINT`"],
          ["Allowed endpoints", "Azure OpenAI and Azure AI services domains are permitted by default (`*.openai.azure.com`, `*.cognitiveservices.azure.com`); other domains require `sp_configure` configuration (Azure SQL Database has restricted outbound domains)"],
          ["On SQL Server 2025", "Disabled by default — enable with `sp_configure`; enabled by default in Azure SQL Database"],
          ["Key parameters", "`@url`, `@method` (default POST? pass explicitly), `@payload`, `@credential`, `@headers`, `@timeout` (1–230 seconds; default 30), `@retry_count` (0–10), `@response OUTPUT`"],
          ["Credentials", "`@credential` names a database scoped credential (managed identity is preferred) — not the URL or API key"]
        ]
      }},
      { note: { tone: "exam", title: "Endpoint domain trap", text: "For Azure OpenAI from SQL, use the Azure OpenAI (OpenAI tab) endpoint `https://<resource>.openai.azure.com/...`. A Microsoft Foundry project endpoint such as `*.services.ai.azure.com` is not the Azure OpenAI domain and will fail. When in doubt, check which endpoint the model deployment itself exposes." } },
      { h: "Error handling and retries", ul: [
        "`@retry_count = 3` lets the procedure retry transient failures (timeouts, brief unavailability) before returning the error.",
        "**429 Too Many Requests**: you exceeded tokens-per-minute or requests-per-minute quota. Add exponential backoff and/or reduce calls (cache answers, retrieve fewer context tokens, batch embeddings).",
        "**401/403**: credential, managed identity role assignment, or endpoint mismatch. **400**: malformed payload or wrong parameters.",
        "Check `@returnValue` before parsing `@response`; on failure `@response` may contain an error body rather than choices.",
        "Keep prompts parameterized with `JSON_OBJECT`; never concatenate raw user input into hand-built JSON where quotes and backslashes could break the payload or inject instructions. Treat retrieved text as untrusted content."
      ]},
      { h: "Production-quality RAG in one stored procedure", flow: [{ t: "Validate question", tone: "" }, { t: "Embed", tone: "cobalt" }, { t: "Hybrid retrieve top-k + keys", tone: "hot" }, { t: "FOR JSON context", tone: "cobalt" }, { t: "JSON prompt (low temp, max_tokens)", tone: "cobalt" }, { t: "Call with credential + retry", tone: "violet" }, { t: "Check status, parse answer", tone: "lime" }, { t: "Log question, sources, latency, tokens", tone: "lime" }] },
      { note: { tone: "tip", title: "Test in the exercise", text: "The module exercise uses an Azure SQL Database with an external model pointing at an Azure OpenAI embedding deployment and a chat deployment, then runs the retrieval + prompt + REST flow end to end. If you can explain each line of the DECLARE / SELECT / EXEC sequence, you are ready for the RAG questions." } }
    ],
    traps: [
      { t: "The model queries the database", d: "It does not. T-SQL retrieves rows, injects them into the prompt, calls the model, and returns the answer." },
      { t: "Pass the API key in @credential", d: "`@credential` is the name of a database scoped credential, not a URL or key." },
      { t: "High temperature for factual answers", d: "Low temperature (0.3–0.5) makes grounded answers consistent. Save creativity for non-factual tasks." },
      { t: "Parse before checking status", d: "Check `@returnValue = 0`; otherwise you are parsing an error body." },
      { t: "More context is always better", d: "Extra chunks add cost and noise. Small top-k, precise retrieval and a strict grounding instruction work best." }
    ],
    checklist: ["Explain retrieval, augmentation and generation and when RAG fits", "Format context with FOR JSON PATH and build prompts with JSON_OBJECT/JSON_ARRAY", "Call sp_invoke_external_rest_endpoint with a credential and parse the choice content", "Handle status codes, 429 throttling, retries and permissions", "State the permission and endpoint-domain rules"]
  });
})();
