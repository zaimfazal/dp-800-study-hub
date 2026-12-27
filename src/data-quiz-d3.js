/* Questions: Domain 3 — Implement AI capabilities in database solutions (15) */
(function () {
  const Q = window.DP.questions;

  Q.push(
    {
      id: "d3q01", domain: 3, topic: "Vector columns", difficulty: "easy", type: "mc",
      prompt: "Embeddings are produced by an Azure OpenAI text-embedding model that returns 1,536 dimensions. Which column definition can store the embedding?",
      options: ["VECTOR(768) NOT NULL", "VECTOR(1536) NOT NULL", "NVARCHAR(1536) NOT NULL", "VARBINARY(MAX) NOT NULL"],
      answer: 1,
      explain: "`VECTOR(n)` declares the exact number of dimensions, and `n` must match the model’s output (1,536 here). The default `float32` element supports up to 1,998 dimensions. Character or binary columns can hold serialized numbers but cannot be used with vector functions or a vector index."
    },
    {
      id: "d3q02", domain: 3, topic: "External models", difficulty: "easy", type: "mc",
      prompt: "You are creating an external model in Azure SQL Database that points at an Azure OpenAI embedding deployment. Which authentication setup is recommended so that no secret is stored in T-SQL?",
      options: ["A database scoped credential using IDENTITY = 'Managed Identity', with the identity granted the Cognitive Services OpenAI User role on the Azure OpenAI resource", "An API key pasted into the LOCATION URL of CREATE EXTERNAL MODEL", "A SQL login stored in the database and passed in the PARAMETERS clause", "A database scoped credential with IDENTITY = 'HTTPEndpointHeaders' containing the API key in the model definition"],
      answer: 0,
      explain: "The managed-identity credential lets Microsoft Entra ID authenticate the database’s identity; granting it `Cognitive Services OpenAI User` on the Azure OpenAI resource authorizes model calls. Keys in URLs or T-SQL text can leak through scripts and source control, and SQL logins do not authenticate to Azure OpenAI. HTTP endpoint header credentials with API keys work but are the fallback, not the passwordless recommendation."
    },
    {
      id: "d3q03", domain: 3, topic: "External endpoints", difficulty: "easy", type: "mc",
      prompt: "A stored procedure calls sp_invoke_external_rest_endpoint to send a prompt to Azure OpenAI. The application role can execute the procedure, but every call fails with an authorization error about external endpoints. What should you grant?",
      options: ["GRANT EXECUTE ANY EXTERNAL ENDPOINT TO the role", "GRANT CONTROL SERVER TO the role", "GRANT ALTER ANY DATABASE SCOPED CREDENTIAL TO the role", "GRANT UNMASK ON the procedure TO the role"],
      answer: 0,
      explain: "Calling `sp_invoke_external_rest_endpoint` (and AI functions that reach external endpoints) requires `EXECUTE ANY EXTERNAL ENDPOINT` in addition to the credential and model permissions. CONTROL SERVER is far too broad. ALTER on credentials lets someone change secrets rather than call endpoints, and UNMASK relates to Dynamic Data Masking."
    },
    {
      id: "d3q04", domain: 3, topic: "Vector metadata", difficulty: "medium", type: "mc",
      prompt: "A developer’s query fails with an error indicating that two vectors do not have matching dimensions. Which function can confirm the number of dimensions stored in a vector variable or column?",
      options: ["VECTOR_NORM(v, 'norm2')", "VECTORPROPERTY(v, 'Dimensions')", "VECTOR_NORMALIZE(v, 'norm2')", "VECTOR_DISTANCE('cosine', v, v)"],
      answer: 1,
      explain: "`VECTORPROPERTY(v, 'Dimensions')` returns the vector’s dimension count (and `'BaseType'` returns its element type). `VECTOR_NORM` returns magnitude, `VECTOR_NORMALIZE` rescales the vector to unit length, and `VECTOR_DISTANCE` would itself raise the dimension error."
    },
    {
      id: "d3q05", domain: 3, topic: "Chunking", difficulty: "medium", type: "mc",
      prompt: "When splitting long documents with AI_GENERATE_CHUNKS, why set an OVERLAP value greater than zero?",
      options: ["To make each chunk shorter so more chunks fit in the embedding model’s token limit", "To repeat the end of one chunk at the start of the next so a sentence or fact split at the boundary still appears intact", "To detect duplicate documents before embedding them", "To force every chunk to have exactly the same number of tokens"],
      answer: 1,
      explain: "Overlap (for example 10–20% of chunk size) carries text from the end of one chunk into the beginning of the next, so information cut by a fixed-size boundary still appears whole in at least one chunk. It increases total tokens rather than reducing them and does not deduplicate documents or guarantee equal token counts."
    },
    {
      id: "d3q06", domain: 3, topic: "Embedding maintenance", difficulty: "medium", type: "mc",
      prompt: "A product catalog receives very high write volume. Embeddings must be regenerated asynchronously from detailed change records that include before and after values of the changed columns, and a downstream process can tolerate seconds of lag. Which mechanism best fits?",
      options: ["An AFTER UPDATE trigger that calls the embedding model synchronously", "Change Tracking polled every hour", "Change Data Capture (CDC) with a downstream process reading change tables", "A nightly TRUNCATE and full re-embed of every row"],
      answer: 2,
      explain: "CDC captures full changed rows (before and after values) asynchronously with low impact on the source transaction, and consumers can read the change tables as needed — a good fit for high volume and asynchronous regeneration. Triggers calling the model synchronously add latency and cost to every write; Change Tracking has no before/after column values; a nightly full re-embed is wasteful and a TRUNCATE would destroy the table."
    },
    {
      id: "d3q07", domain: 3, topic: "Exact vs approximate search", difficulty: "easy", type: "mc",
      prompt: "A products table has 2 million embedding rows. Searches must return in well under a second, and the team accepts a small chance of missing a true nearest neighbor. Which approach should they use?",
      options: ["VECTOR_DISTANCE('cosine', @query, DescriptionVector) ordered over the whole table", "VECTOR_SEARCH with a DiskANN vector index and an appropriate TOP_N", "SELECT TOP 10 * FROM Products ORDER BY Name", "FREETEXTTABLE over the Description column only"],
      answer: 1,
      explain: "`VECTOR_SEARCH` uses the DiskANN graph index to visit a subset of vectors, giving approximate nearest neighbors at sub-linear cost — the right tool for millions of rows with relaxed exactness. `VECTOR_DISTANCE` over every row is exact but scans all 2 million vectors. Alphabetical ordering and keyword-only search do not do semantic similarity."
    },
    {
      id: "d3q08", domain: 3, topic: "Vector post-filtering", difficulty: "hard", type: "mc",
      prompt: "You run VECTOR_SEARCH with TOP_N = 10 and then filter WHERE CategoryID = 7 outside the function. The query returns only 2 rows although hundreds of CategoryID 7 products exist. What is the cause and the best fix?",
      options: ["The vector index is corrupt; rebuild it to return more rows", "VECTOR_SEARCH finds the 10 nearest vectors across all categories first and the WHERE filter is applied afterwards; over-fetch a larger TOP_N (or pre-filter with exact search on the CategoryID 7 subset) before taking 10", "VECTOR_SEARCH requires TOP_N to be at least 50, so 10 is rejected", "Change the metric from cosine to Euclidean so category filtering happens before the search"],
      answer: 1,
      explain: "`VECTOR_SEARCH` applies WHERE conditions after it returns the `TOP_N` nearest vectors. If most of those 10 belong to other categories, filtering leaves few rows. Over-fetching (request a larger TOP_N, filter, then take the desired count) or running exact `VECTOR_DISTANCE` inside a pre-filtered set of CategoryID 7 rows preserves semantic ranking and returns enough results. Changing the metric does not change filter order."
    },
    {
      id: "d3q09", domain: 3, topic: "Vector index usage", difficulty: "medium", type: "mc",
      prompt: "A DiskANN vector index was created WITH (METRIC = 'cosine', TYPE = 'DiskANN') on dbo.Products(DescriptionVector). A query calls VECTOR_SEARCH with METRIC = 'euclidean'. What happens?",
      options: ["The query returns Euclidean-ranked results, but the index cannot be used for that metric, so the index is not leveraged for the search", "The engine silently converts the index to Euclidean and returns approximate results", "The query returns cosine-ranked results because the index metric wins", "The query fails to compile and the index must be dropped"],
      answer: 0,
      explain: "The metric in `VECTOR_SEARCH` must match the index metric for the index to be used. With a mismatched metric the query still returns correct Euclidean-ranked results using exact search rather than the DiskANN index — correct but slower. The index is not silently changed, and the query does not return cosine results."
    },
    {
      id: "d3q10", domain: 3, topic: "RRF concept", difficulty: "easy", type: "mc",
      prompt: "Why does Reciprocal Rank Fusion combine full-text and vector search results using ranks rather than adding their raw scores?",
      options: ["Because BM25 relevance scores and vector distances use different scales, so ranks are comparable while raw scores are not", "Because full-text search does not return any score", "Because vector distances are always between 0 and 1 while RRF needs percentages", "Because ranks are faster to compute than distances"],
      answer: 0,
      explain: "BM25 scores, cosine distances and dot products each have their own scale and direction of “better”. Summing raw values would let one source dominate. RRF converts each list to positions and scores an item as Σ 1/(k + rank), which needs no normalization and treats each source fairly. Full-text table-valued functions do return RANK, and RRF is about quality rather than compute speed."
    },
    {
      id: "d3q11", domain: 3, topic: "RRF calculation", difficulty: "medium", type: "mc",
      prompt: "Using Reciprocal Rank Fusion with k = 60, item A is ranked 2nd by full-text search and 1st by vector search. What is A’s combined RRF score?",
      options: ["1/62 + 1/61 ≈ 0.0325", "1/60 + 1/62 ≈ 0.0328", "2/61 + 1/62 ≈ 0.0489", "1/2 + 1/1 = 1.5"],
      answer: 0,
      explain: "Each source contributes `1 / (k + rank)` using the item’s rank in that list: full-text rank 2 gives `1/(60+2) = 1/62 ≈ 0.01613`; vector rank 1 gives `1/(60+1) = 1/61 ≈ 0.01639`. Adding them yields about 0.0325. Raw ranks are not added directly, and k is added to each rank rather than to the total."
    },
    {
      id: "d3q12", domain: 3, topic: "REST endpoint responses", difficulty: "medium", type: "mc",
      prompt: "sp_invoke_external_rest_endpoint returns @returnValue = 429 when your stored procedure calls Azure OpenAI. What does this mean and what is the appropriate response?",
      options: ["The call succeeded but the answer was filtered; lower max_tokens", "The credential is invalid; recreate the database scoped credential", "The request was throttled for exceeding rate or token quota; retry with backoff (and/or reduce calls, context size or batch rate)", "The endpoint domain is not allowed; enable it with sp_configure"],
      answer: 2,
      explain: "The procedure returns 0 for success and otherwise the HTTP status code. HTTP 429 means too many requests / tokens-per-minute exceeded. Back off and retry (the `@retry_count` parameter handles transient failures, and you can add your own backoff), and reduce load by batching embeddings, trimming retrieved context or caching answers. Invalid credentials produce 401/403; a disallowed domain produces its own configuration/permission error."
    },
    {
      id: "d3q13", domain: 3, topic: "RAG response parsing", difficulty: "medium", type: "mc",
      prompt: "A chat completion response is stored in @response after a successful call to sp_invoke_external_rest_endpoint. Which expression extracts the assistant’s answer text from the Azure OpenAI response?",
      options: ["JSON_VALUE(@response, '$.result.choices[0].message.content')", "JSON_VALUE(@response, '$.response.message')", "JSON_QUERY(@response, '$.result.content')", "JSON_VALUE(@response, '$.choices[0].text')"],
      answer: 0,
      explain: "`sp_invoke_external_rest_endpoint` exposes the service’s body under `$.result`. For Azure OpenAI chat completions, the assistant text sits at `result.choices[0].message.content`, a scalar, so `JSON_VALUE` extracts it. `choices[0].text` is the legacy completions shape, and JSON_QUERY is for objects/arrays."
    },
    {
      id: "d3q14", domain: 3, topic: "RAG pipeline", difficulty: "medium", type: "order",
      prompt: "Place the steps of a T-SQL RAG flow in the order they run when a user asks a question.",
      order: ["Generate an embedding for the user’s question", "Retrieve the top-k most relevant rows from the database", "Format the retrieved rows as JSON context with FOR JSON", "Build the system and user messages and the request payload with JSON_OBJECT / JSON_ARRAY", "Call the chat model with sp_invoke_external_rest_endpoint", "Check the status code and read the answer with JSON_VALUE"],
      explain: "Retrieval is semantic, so the question must be embedded with the same model that embedded the corpus, then vector/hybrid search returns top-k rows. Those rows become JSON context embedded into a grounded prompt inside a JSON payload. The REST call sends it to the chat model, and after confirming the call succeeded (return value 0) the answer is read from the response JSON."
    },
    {
      id: "d3q15", domain: 3, topic: "RAG grounding", difficulty: "easy", type: "mc",
      prompt: "A RAG stored procedure produces confident but incorrect product answers that sometimes ignore the retrieved data. Which change most directly improves grounding?",
      options: ["Increase temperature to 1.2 so the model explains itself more", "Instruct in the system message to answer using only the provided context and to say when the information is insufficient, and keep temperature low", "Remove the retrieved context to shorten the prompt", "Increase max_tokens so the answer can be longer"],
      answer: 1,
      explain: "Grounding is controlled by the system message (use only the provided data; admit when it is insufficient) plus a low temperature (about 0.3–0.5) for consistent, factual output. Raising temperature increases creativity and drift; removing context turns the task into an ungrounded chat; longer output limits do not improve accuracy."
    }
  );
})();
