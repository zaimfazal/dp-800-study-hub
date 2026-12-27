/* Study plan, sprint schedule, and lab datasets. */
(function () {
  const DP = window.DP;

  /* ---------------- 4-day sprint (Dec 27–30, 2026) ---------------- */
  DP.sprint = {
    startDate: '2026-12-27',
    endDate: '2026-12-31',
    intensity: {
      light: { label: 'Light', desc: 'Tier 1 only · ~1–1½ h a day — the minimum that keeps momentum.' },
      standard: { label: 'Standard', desc: 'Tiers 1–2 · ~2½–3 h a day — the recommended pace.' },
      full: { label: 'Full sprint', desc: 'All tiers · ~3–3½ h a day — finish with every stretch task.' }
    },
    days: [
      {
        id: 'd1', dow: 'Sun', date: 'Dec 27', short: 'Sun, Dec 27', theme: 'Rebuild the SQL foundation',
        blurb: 'Knock the rust off T-SQL: schema design, programmability, joins, CTEs and window functions — the base for 35–40% of the exam.',
        tasks: [
          { id: 'd1t1', title: 'Lessons 1–3: tables, indexes, JSON columns & partitioning', desc: 'Read the three design lessons and take notes on data types, rowstore vs columnstore, temporal vs ledger, and partition elimination.', min: 50, tier: 1, tag: 'D1', link: { label: 'Open lesson 1', href: '#/learn/l01' }, mission: true },
          { id: 'd1t2', title: 'Lab: Query Order + JOIN Lab', desc: 'Place the clauses in logical processing order, then switch through INNER, LEFT, RIGHT, FULL, CROSS, SEMI and ANTI joins until each row count makes sense.', min: 25, tier: 1, tag: 'D1', link: { label: 'Open Query Order', href: '#/lab/order' }, mission: true },
          { id: 'd1t3', title: 'Lessons 4–5: views, procedures, triggers, CTEs & windows', desc: 'Match each object to a scenario; write ROW_NUMBER vs RANK vs DENSE_RANK from memory; know why a window function cannot go in WHERE.', min: 45, tier: 2, tag: 'D1', link: { label: 'Open lesson 4', href: '#/learn/l04' } },
          { id: 'd1t4', title: 'Lessons 6–7: JSON, regex, fuzzy/graph, error handling', desc: 'JSON_VALUE vs JSON_QUERY vs OPENJSON, regex functions and flags, the three fuzzy functions, MATCH graph syntax, NOT EXISTS and XACT_STATE.', min: 50, tier: 2, tag: 'D1', link: { label: 'Open lesson 6', href: '#/learn/l06' } },
          { id: 'd1t5', title: 'D1 domain drill: 19 questions', desc: 'Do it closed-book, then read every explanation — especially the ones you got right by guessing.', min: 25, tier: 2, tag: 'D1', link: { label: 'Start D1 drill', href: '#/quiz/drill/1' } },
          { id: 'd1t6', title: 'Stretch: write a transaction-safe procedure from memory', desc: 'SET XACT_ABORT ON, TRY/CATCH, XACT_STATE check, THROW — in the right order, without looking.', min: 15, tier: 3, tag: 'D1', link: { label: 'Review lesson 7', href: '#/learn/l07' } }
        ]
      },
      {
        id: 'd2', dow: 'Mon', date: 'Dec 28', short: 'Mon, Dec 28', theme: 'Advanced T-SQL, AI-assisted dev & security',
        blurb: 'Finish the developer half, then switch hats to security: encryption layers, masking, row-level security, least privilege and secure endpoints.',
        tasks: [
          { id: 'd2t1', title: 'Security Triage lab: 10 real-world scenarios', desc: 'Decide whether each case calls for TDE, Always Encrypted, DDM, RLS, permissions or an API control — and why.', min: 20, tier: 1, tag: 'D2', link: { label: 'Open Security Triage', href: '#/lab/triage' }, mission: true },
          { id: 'd2t2', title: 'Lessons 9–10: encryption, DDM, RLS, permissions & endpoints', desc: 'Learn the “what each control does NOT protect” table. Know the DDM mask patterns and the filter-vs-block predicate difference.', min: 45, tier: 1, tag: 'D2', link: { label: 'Open lesson 9', href: '#/learn/l09' }, mission: true },
          { id: 'd2t3', title: 'Lesson 8: Copilot, instruction files & MCP', desc: 'AI assists, you remain responsible: review, sp_executesql, least-privilege MCP identities, repo instruction files.', min: 25, tier: 2, tag: 'D1', link: { label: 'Open lesson 8', href: '#/learn/l08' } },
          { id: 'd2t4', title: 'D2 domain drill: 18 questions', desc: 'Pay attention to the permission-scope ordering and CI/CD pipeline questions.', min: 25, tier: 2, tag: 'D2', link: { label: 'Start D2 drill', href: '#/quiz/drill/2' } },
          { id: 'd2t5', title: 'Recap lesson 7 + retry missed questions', desc: 'Spaced repetition: revisit errors from the D1 drill while they are still fresh.', min: 15, tier: 2, tag: 'D1', link: { label: 'Review missed', href: '#/quiz/missed' } },
          { id: 'd2t6', title: 'Stretch: explain filter vs block predicate out loud', desc: 'If you cannot explain why a user could insert a row they then cannot see, re-read lesson 9.', min: 10, tier: 3, tag: 'D2', link: { label: 'Open lesson 9', href: '#/learn/l09' } }
        ]
      },
      {
        id: 'd3', dow: 'Tue', date: 'Dec 29', short: 'Tue, Dec 29', theme: 'Performance, delivery, Azure & AI search',
        blurb: 'Half the exam lives here: optimize and deploy (35–40%) plus the AI search stack (25–30%). Run the simulators before reading the lessons — the visuals make the rules stick.',
        tasks: [
          { id: 'd3t1', title: 'Vector Arena: exact vs approximate search', desc: 'Drag the query between clusters, switch metrics, then flip to ANN and watch which vectors DiskANN skips — and what that does to recall.', min: 15, tier: 1, tag: 'D3', link: { label: 'Open Vector Arena', href: '#/lab/vector' }, mission: true },
          { id: 'd3t2', title: 'Hybrid Lab: keyword, vector and RRF', desc: 'Run three queries, move k, and see why ranks beat raw scores. Find a case where a document wins by appearing in both lists.', min: 15, tier: 1, tag: 'D3', link: { label: 'Open Hybrid Lab', href: '#/lab/hybrid' }, mission: true },
          { id: 'd3t3', title: 'Lessons 15–18: models, embeddings, vector search, intelligent search', desc: 'External models, chunking & maintenance options, VECTOR_DISTANCE/VECTOR_SEARCH rules, post-filtering, BM25, RRF and metrics.', min: 55, tier: 2, tag: 'D3', link: { label: 'Open lesson 15', href: '#/learn/l15' } },
          { id: 'd3t4', title: 'Lessons 11–12: performance tiers, isolation, plans, Query Store & deadlocks', desc: 'Know the isolation matrix cold, when to pick serverless/Business Critical/Hyperscale, and how to react to a plan regression or error 1205.', min: 45, tier: 2, tag: 'D2', link: { label: 'Open lesson 11', href: '#/learn/l11' } },
          { id: 'd3t5', title: 'Lessons 13–14: SQL projects CI/CD, DAB, monitoring & change events', desc: '.sqlproj → dacpac → SqlPackage, drift, secrets/OIDC, DAB config, Application Insights and the change-mechanism decision table.', min: 45, tier: 2, tag: 'D2', link: { label: 'Open lesson 13', href: '#/learn/l13' } },
          { id: 'd3t6', title: 'Stretch: D3 domain drill (15 questions)', desc: 'Timed, no notes. Any missed RRF or vector-index rule goes on your cheat sheet.', min: 20, tier: 3, tag: 'D3', link: { label: 'Start D3 drill', href: '#/quiz/drill/3' } }
        ]
      },
      {
        id: 'd4', dow: 'Wed', date: 'Dec 30', short: 'Wed, Dec 30', theme: 'RAG, full mock & final polish',
        blurb: 'Connect everything in the RAG lab, sit one timed 40-question mock under exam conditions, review every miss, and finish with the cheat sheet and exam logistics.',
        tasks: [
          { id: 'd4t1', title: 'Lab: build the RAG pipeline decision by decision', desc: 'Six stages from question embedding to parsing the response. Score 6/6 and explain the endpoint-domain and permission traps.', min: 15, tier: 1, tag: 'D3', link: { label: 'Open RAG Lab', href: '#/lab/rag' }, mission: true },
          { id: 'd4t2', title: 'Lesson 19: RAG end to end in T-SQL', desc: 'Reread the full flow now that you have run the lab: FOR JSON context, JSON_OBJECT prompt, REST call, JSON_VALUE answer.', min: 30, tier: 1, tag: 'D3', link: { label: 'Open lesson 19', href: '#/learn/l19' }, mission: true },
          { id: 'd4t3', title: 'Full mock exam: 40 weighted questions in 45 minutes', desc: 'Closed-book, phone away. Flag anything uncertain and finish even if time expires — then review every question.', min: 45, tier: 1, tag: 'MIXED', link: { label: 'Start mock exam', href: '#/quiz/mock' }, mission: true },
          { id: 'd4t4', title: 'Review missed questions and weak domains', desc: 'Read each explanation, write the rule in your own words, and redo missed questions until they are boring.', min: 20, tier: 2, tag: 'MIXED', link: { label: 'Review missed', href: '#/quiz/missed' } },
          { id: 'd4t5', title: 'Official Microsoft practice assessment', desc: 'Take the practice assessment at aka.ms/DP800-PA. It is the closest preview of Microsoft’s question style.', min: 30, tier: 2, tag: 'MIXED', link: { label: 'Open practice assessment', href: 'https://aka.ms/DP800-PA' } },
          { id: 'd4t6', title: 'Read and print the one-page cheat sheet', desc: 'Numbers, syntax and traps in one place. Review it the morning of the exam.', min: 15, tier: 2, tag: 'MIXED', link: { label: 'Open cheat sheet', href: '#/cheat' } },
          { id: 'd4t7', title: 'Exam logistics: Pearson VUE, ID, 120 minutes', desc: 'Confirm your appointment, test your ID and setup, read the exam sandbox, and skim the study guide one last time.', min: 10, tier: 3, tag: 'MIXED', link: { label: 'Exam sandbox', href: 'https://aka.ms/examdemo' } },
          { id: 'd4t8', title: 'Stretch: redo any lab where you did not score 80%+', desc: 'Vector recall, RRF ranking, RAG decisions, triage, clause order or joins — one clean pass each.', min: 20, tier: 3, tag: 'MIXED', link: { label: 'Open labs', href: '#/lab' } }
        ]
      }
    ]
  };

  /* ---------------- Security Triage scenarios ---------------- */
  DP.securityScenarios = [
    {
      id: 's01', area: 'Encryption', scenario: 'Diagnoses must stay hidden from DBAs',
      prompt: 'A hospital stores patient diagnoses in Azure SQL Database. Compliance says database administrators must never see plaintext diagnoses, even while the engine processes a query. The client application still needs to read and write them. What should you implement?',
      options: ['Transparent Data Encryption (TDE)', 'Always Encrypted', 'Dynamic Data Masking (DDM)', 'Row-Level Security (RLS)'],
      answer: 1,
      explain: 'Always Encrypted keeps column master keys on the client, so the database engine only handles ciphertext. TDE decrypts transparently for the engine (DBAs can read data). DDM only masks returned values and RLS only filters rows.'
    },
    {
      id: 's02', area: 'Encryption', scenario: 'A stolen backup must be unreadable',
      prompt: 'An on-premises SQL Server backup tape is lost. The security team wants the backup files and database files to be unreadable without the key, with no application changes. What should you enable?',
      options: ['Column-level encryption on the sensitive columns', 'Dynamic Data Masking', 'Transparent Data Encryption (TDE)', 'Always Encrypted with randomized encryption'],
      answer: 2,
      explain: 'TDE encrypts database files, the transaction log and backups at rest, transparently, with no application changes. Column-level and Always Encrypted protect specific columns but require application changes and do not encrypt the whole backup by themselves.'
    },
    {
      id: 's03', area: 'Dynamic Data Masking', scenario: 'Support reps should see only the last 4 digits',
      prompt: 'Support agents query dbo.Customers and should see the credit card number as XXXX-XXXX-XXXX-1234. Fraud analysts must see the real value. Underlying data must not change. What combination works?',
      options: ['RLS filter predicate by role + TDE', 'Mask column with partial(0, \'XXXX-XXXX-XXXX-\', 4); GRANT UNMASK to the FraudAnalysts role', 'Always Encrypted with deterministic encryption', 'Mask column with default(); DENY SELECT to support agents'],
      answer: 1,
      explain: 'partial() keeps the chosen trailing characters and pads the rest. Users without UNMASK see the masked value; granting UNMASK (optionally on just that column) to FraudAnalysts lets them see the real value. DDM is presentation-layer only, so treat it as a privacy convenience, not the only control for highly sensitive data.'
    },
    {
      id: 's04', area: 'Row-Level Security', scenario: 'Tenants must see only their own orders',
      prompt: 'Contoso hosts many tenants in one Azure SQL Database. Each tenant must see and modify only its own rows in dbo.Orders, and an attempt to insert a row for another tenant must fail with an error. What should you configure?',
      options: ['A view per tenant that filters on TenantID', 'RLS with a filter predicate plus block predicates for the write operations', 'Dynamic Data Masking on the TenantID column', 'TDE and an application WHERE clause'],
      answer: 1,
      explain: 'RLS predicate functions read the tenant from SESSION_CONTEXT or the caller identity. Filter predicates hide other tenants’ rows from SELECT/UPDATE/DELETE; block predicates raise an error for writes that would violate the rule. Relying on application WHERE clauses or views can be bypassed by ad hoc queries.'
    },
    {
      id: 's05', area: 'Permissions', scenario: 'Schema access, one exception table',
      prompt: 'The SalesAnalyst role needs SELECT on every table and view in the Sales schema. It must not read dbo.EmployeeSalaries. Future tables in Sales should be readable automatically. What is the cleanest permission setup?',
      options: ['GRANT SELECT ON SCHEMA::Sales TO SalesAnalyst; DENY SELECT ON dbo.EmployeeSalaries TO SalesAnalyst', 'GRANT SELECT ON every Sales table individually; no DENY needed', 'DENY SELECT ON SCHEMA::Sales; GRANT SELECT on each table except the salaries table', 'GRANT SELECT ON SCHEMA::Sales TO SalesAnalyst; REVOKE SELECT ON dbo.EmployeeSalaries TO SalesAnalyst'],
      answer: 0,
      explain: 'A schema-level GRANT covers existing and future objects in the schema. DENY on the specific table overrides the broader GRANT. REVOKE only removes a grant and does not override a schema-level GRANT from the role, and per-table grants miss future tables.'
    },
    {
      id: 's06', area: 'Passwordless access', scenario: 'No keys in code for Azure OpenAI',
      prompt: 'An Azure SQL Database must generate embeddings by calling an Azure OpenAI embedding deployment. The security team forbids API keys in T-SQL, configuration files or source control. What should you set up?',
      options: ['Store the API key in an HTTPEndpointHeaders database scoped credential', 'Use a managed-identity database scoped credential and grant the Azure SQL logical server identity the Cognitive Services OpenAI User role on the Azure OpenAI resource', 'Grant the application’s SQL login db_owner on the database', 'Store the key in the model name inside CREATE EXTERNAL MODEL'],
      answer: 1,
      explain: 'Managed identity gives Azure SQL an Microsoft Entra identity that Azure OpenAI recognizes. Granting `Cognitive Services OpenAI User` on the Azure OpenAI resource authorizes the call; the credential uses IDENTITY = \'Managed Identity\' and carries no secret. Option A is the fallback when identity isn’t possible; C and D do not solve authentication to Azure OpenAI.'
    },
    {
      id: 's07', area: 'Auditing', scenario: 'Two years of activity logs, queried with KQL',
      prompt: 'The security team needs a two-year record of database activity from Azure SQL Database and wants to run KQL queries against it alongside other Azure logs. Where should the audit records be sent?',
      options: ['A local file share on the SQL Server machine', 'A Log Analytics workspace', 'The msdb system database', 'Under Query Store in the user database'],
      answer: 1,
      explain: 'Azure SQL auditing can write to Azure Blob Storage, Log Analytics or Event Hubs. A Log Analytics workspace stores logs for KQL analysis and correlation across Azure resources. Local files are not an Azure SQL Database auditing option; Query Store holds query performance data, not audit records.'
    },
    {
      id: 's08', area: 'GraphQL & DAB', scenario: 'Do not advertise the GraphQL schema',
      prompt: 'A Data API Builder GraphQL endpoint will be exposed to the internet. Attackers should not be able to introspect the schema to learn every entity and field. Which configuration change addresses this?',
      options: ['Set runtime.graphql.allow-introspection to false', 'Set runtime.rest.enabled to false', 'Remove the anonymous role from every entity', 'Set runtime.graphql.path to /graphql'],
      answer: 0,
      explain: 'Introspection is a GraphQL feature that returns the schema. Setting allow-introspection to false disables it in production. Removing anonymous access is good authorization hygiene but is a separate control; disabling REST does not affect GraphQL.'
    },
    {
      id: 's09', area: 'Data API Builder', scenario: 'Only tables with explicit roles should be reachable',
      prompt: 'A DAB config lists several entities. For the entity Product the configuration includes permissions for role "inventory-manager" only. A request arrives as role "anonymous". What happens?',
      options: ['Anonymous callers can read Product because read is the default action', 'The request is rejected because the anonymous role has no permission defined for that entity', 'Anonymous callers can call any stored procedure exposed by DAB', 'Anonymous callers can read the entity but not modify it'],
      answer: 1,
      explain: 'DAB entities have no permissions by default. Access requires an explicit permission entry for the caller’s role with the actions it needs (create, read, update, delete, execute, or *). A role with no entry for the entity is denied; there is no implicit read-only default.'
    },
    {
      id: 's10', area: 'MCP & Copilot', scenario: 'Copilot needs schema context, not write access',
      prompt: 'A team wants GitHub Copilot to answer questions about their SQL database through an MCP server. The assistant only needs to read a few views that expose safe data. Which approach is the best security practice?',
      options: ['Connect with db_owner so the assistant never hits permission errors', 'Create a dedicated identity with SELECT only on those views, expose only what is needed, and review tool calls', 'Share the developers’ admin connection string in mcp.json so everyone uses the same tools', 'Disable authentication on the MCP server because it only runs locally'],
      answer: 1,
      explain: 'MCP tools act with the identity and scope you give them. A dedicated least-privilege identity (read-only views only) limits damage from mistakes or prompt injection in retrieved data. Shared admin credentials in repo files, db_owner, and unauthenticated endpoints all expand the blast radius.'
    }
  ];

  /* ---------------- RAG pipeline stages ---------------- */
  DP.ragStages = [
    {
      id: 'embed', title: '1 · Embed the user’s question',
      sub: 'The question must live in the same vector space as the stored content.',
      options: [
        { t: 'AI_GENERATE_EMBEDDINGS(@userQuestion USE MODEL EmbeddingModel)', sub: 'EmbeddingModel = text-embedding-3-small, the same 1536-dimension model used for the Products table', ok: true, code: "DECLARE @queryVector VECTOR(1536) =\n    AI_GENERATE_EMBEDDINGS(@userQuestion USE MODEL EmbeddingModel);" },
        { t: 'AI_GENERATE_EMBEDDINGS(@userQuestion USE MODEL ChatModel)', sub: 'ChatModel = gpt-4o-mini, a chat/completion deployment', ok: false, why: 'A chat model generates text, not a vector. The embedding must come from the same embedding model that produced the stored vectors — different models produce incompatible vector spaces (and dimensions).', code: "DECLARE @queryVector VECTOR(1536) =\n    AI_GENERATE_EMBEDDINGS(@userQuestion USE MODEL ChatModel); -- wrong model type" },
        { t: 'Skip embedding — search the text directly with LIKE', sub: 'Full-text style keyword matching on the question', ok: false, why: 'LIKE keyword matching misses paraphrases. You built embeddings so “Which pedals fit my bike?” can match a product described as “compatible with Mountain-500”. If keyword matching is also wanted, use hybrid retrieval (full-text + vector).', code: "-- no query vector; keyword-only retrieval" }
      ]
    },
    {
      id: 'retrieve', title: '2 · Retrieve the most relevant rows',
      sub: 'Small, focused context beats dumping the whole catalog into the prompt.',
      options: [
        { t: 'VECTOR_SEARCH with TOP_N = 3–5, ORDER BY distance', sub: 'Return the closest few rows (with ProductID, Name, Description) using the index and metric that match the corpus', ok: true, code: "SELECT TOP (3) s.ProductID, s.Name, s.Description, s.distance\nFROM VECTOR_SEARCH(\n    TABLE = dbo.Products AS t,\n    COLUMN = DescriptionVector,\n    SIMILAR_TO = @queryVector,\n    METRIC = 'cosine',\n    TOP_N = 3\n) AS s\nORDER BY s.distance;" },
        { t: 'Return every row from dbo.Products', sub: 'The model can pick what matters', ok: false, why: 'The whole catalog explodes token cost, adds irrelevant noise and makes the model more likely to miss the right facts. Retrieve a small top-k (3–5) — and over-fetch only if you post-filter by category or tenant.', code: "SELECT ProductID, Name, Description\nFROM dbo.Products; -- no ranking, every row" },
        { t: 'Use VECTOR_DISTANCE with TOP 3, no ORDER BY', sub: 'Rank in the application later', ok: false, why: 'TOP without ORDER BY returns an arbitrary three rows. Exact search needs ORDER BY the distance expression so the smallest distances come back; VECTOR_SEARCH returns its TOP_N nearest rows and you ORDER BY s.distance for display.', code: "SELECT TOP (3) ProductID, Name, Description, -- no ORDER BY: arbitrary rows\n       VECTOR_DISTANCE('cosine', @queryVector, DescriptionVector) AS distance\nFROM dbo.Products;" }
      ]
    },
    {
      id: 'context', title: '3 · Format the retrieved rows as context',
      sub: 'One JSON string goes into the prompt; structure keeps fields readable to the model.',
      options: [
        { t: "FOR JSON PATH, ROOT('products'), INCLUDE_NULL_VALUES", sub: 'Serialize the top rows as a JSON object with a named products array and explicit nulls', ok: true, code: "DECLARE @context nvarchar(max) = (\n    SELECT TOP (3) ProductID, Name, Description\n    FROM dbo.Products ORDER BY ProductID\n    FOR JSON PATH, ROOT('products'), INCLUDE_NULL_VALUES\n);\n-- {\"products\":[{\"ProductID\":...,\"Name\":\"...\",\"Description\":\"...\"}]}" },
        { t: 'Concatenate the columns with commas into one string', sub: 'Columns joined by “,”', ok: false, why: 'Comma-concatenation loses field names and makes values (which may themselves contain commas) ambiguous. JSON keeps keys with values and is easy for the model to read. WITHOUT_ARRAY_WRAPPER is only for a single-row result; here ROOT names the array.', code: "-- @context = '1,Tourer Pedal,compatible with Mountain-500'" },
        { t: 'No context — just ask the question', sub: 'The model probably knows Adventure Works', ok: false, why: 'That is not RAG: the model would answer from training data instead of your catalog. Retrieval plus formatting the retrieved rows into the prompt is what grounds the answer in your data.', code: "-- @payload has only: {\"messages\":[{\"role\":\"user\",\"content\":@userQuestion}]}" }
      ]
    },
    {
      id: 'prompt', title: '4 · Build the grounded chat request',
      sub: 'A system instruction sets scope; the user message carries context and the question. Settings control cost and consistency.',
      options: [
        { t: 'System: use only the provided data, admit gaps. User: context + question. temperature 0.3, max_tokens 500. Built with JSON_OBJECT / JSON_ARRAY', sub: 'Grounded, consistent and bounded', ok: true, code: "DECLARE @payload nvarchar(max) = JSON_OBJECT(\n  'messages': JSON_ARRAY(\n    JSON_OBJECT('role':'system', 'content': @systemMessage),\n    JSON_OBJECT('role':'user',   'content': @userMessage)\n  ),\n  'max_tokens': 500,\n  'temperature': 0.3\n);" },
        { t: 'Single user message with the question only; temperature 1.2, max_tokens 4000', sub: 'Let the model be creative and thorough', ok: false, why: 'No system grounding instruction means the model may answer from general knowledge. Temperature 1.2 makes output creative and less factual; 4,000 max tokens raises cost and allows rambling answers.', code: "{\"messages\":[{\"role\":\"user\",\"content\":@userQuestion}],\"max_tokens\":4000,\"temperature\":1.2}" },
        { t: 'System: “You are a helpful assistant. Use your general knowledge to answer.” User: question + context', sub: 'Friendly and broad', ok: false, why: 'Explicitly inviting general knowledge defeats grounding. The system message should restrict the model to the provided product data, say “I don’t know” when the data is insufficient, and optionally set a concise answer format.', code: "'content': 'You are a helpful assistant. Use your general knowledge to answer.'" }
      ]
    },
    {
      id: 'invoke', title: '5 · Call the model through REST',
      sub: 'The endpoint, credential, retry and payload body are all part of the design.',
      options: [
        { t: 'sp_invoke_external_rest_endpoint: @url on *.openai.azure.com/openai/deployments/{chat}/chat/completions, @payload, @credential = DB-scoped credential, @retry_count = 3', sub: 'Azure OpenAI chat completions endpoint, managed-identity credential, retries for transient failures', ok: true, code: "EXECUTE @returnValue = sp_invoke_external_rest_endpoint\n    @url = N'https://my-ai.openai.azure.com/openai/deployments/gpt-4o-mini/chat/completions?api-version=2024-10-21',\n    @method = 'POST',\n    @payload = @payload,\n    @credential = N'https://my-ai.openai.azure.com',\n    @retry_count = 3,\n    @response = @response OUTPUT;" },
        { t: 'Call the Microsoft Foundry project endpoint *.services.ai.azure.com/... instead', sub: 'The project has the model deployment', ok: false, why: 'For the SQL REST call, use the Azure OpenAI endpoint shape (*.openai.azure.com/openai/deployments/.../chat/completions). The Foundry project endpoint on *.services.ai.azure.com is a different API surface and is not the allowed Azure OpenAI domain used by this flow.', code: "EXEC sp_invoke_external_rest_endpoint\n    @url = N'https://my-project.services.ai.azure.com/...'; -- wrong endpoint surface" },
        { t: 'Pass the endpoint URL only; SQL will figure out the body and auth', sub: 'Keep it simple', ok: false, why: 'sp_invoke_external_rest_endpoint does not invent a payload or authenticate by itself. You must send @payload (messages, max_tokens, temperature) and name a @credential (database scoped credential); otherwise you get errors or 401.', code: "EXEC sp_invoke_external_rest_endpoint @url = N'https://my-ai.openai.azure.com/';" }
      ]
    },
    {
      id: 'parse', title: '6 · Check status and parse the answer',
      sub: 'A successful call still needs careful extraction; a failed call must not be parsed as an answer.',
      options: [
        { t: 'If @returnValue = 0, JSON_VALUE(@response, \'$.result.choices[0].message.content\'); otherwise THROW an error', sub: 'Status first, then the assistant message path', ok: true, code: "IF @returnValue = 0\n    SELECT @userQuestion AS Question,\n           JSON_VALUE(@response, '$.result.choices[0].message.content') AS Answer;\nELSE\n    THROW 50001, 'Model call failed', 1;" },
        { t: "JSON_VALUE(@response, '$.choices[0].text')", sub: 'Read the completion text', ok: false, why: 'Two problems: sp_invoke_external_rest_endpoint nests the service body under $.result, and chat completions return the assistant message at choices[0].message.content — choices[0].text is the legacy completions shape. Also check @returnValue first.', code: "SELECT JSON_VALUE(@response, '$.choices[0].text'); -- wrong path and no status check" },
        { t: 'Return the raw @response to the user and let the app read it', sub: 'The application knows JSON', ok: false, why: 'Returning the raw response exposes internal metadata and error bodies on failure. Parse the answer after confirming @returnValue = 0. A 429 response body does not contain an answer at all. For production, log the raw response server-side and return the clean answer.', code: "SELECT @response AS RawResponse; -- leaks metadata; parses errors as if they were answers" }
      ]
    }
  ];

  /* ---------------- Query Order puzzle ---------------- */
  DP.clauseOrder = {
    prompt: 'SELECT CustomerID, ROW_NUMBER() OVER (PARTITION BY CustomerID ORDER BY OrderDate DESC) AS rn FROM Sales.Orders WHERE TotalAmount > 100 GROUP BY CustomerID HAVING COUNT(*) > 1 ORDER BY CustomerID',
    tokens: [
      { id: 'from', text: 'FROM / JOIN', order: 1, why: 'Resolves tables and joins first — everything else works on this row source.' },
      { id: 'where', text: 'WHERE', order: 2, why: 'Filters individual rows. Window functions do not exist yet, which is why OVER() cannot appear here.' },
      { id: 'group', text: 'GROUP BY', order: 3, why: 'Collapses rows into groups before HAVING and aggregates.' },
      { id: 'having', text: 'HAVING', order: 4, why: 'Filters groups produced by GROUP BY.' },
      { id: 'select', text: 'SELECT (window functions)', order: 5, why: 'Computes the select list, including DISTINCT and window functions. Aliases defined here are not visible to WHERE.' },
      { id: 'order', text: 'ORDER BY', order: 6, why: 'Sorts the final result — and is the only clause allowed to use SELECT column aliases (plus TOP/OFFSET with ORDER BY).' }
    ]
  };

  /* ---------------- SQL labs: JOIN data ---------------- */
  DP.joinData = {
    customers: [
      { id: 1, name: 'Ada Lovelace', city: 'London' },
      { id: 2, name: 'Grace Hopper', city: 'New York' },
      { id: 3, name: 'Alan Turing', city: 'Manchester' },
      { id: 4, name: 'Edsger Dijkstra', city: 'Rotterdam' },
      { id: 5, name: 'Margaret Hamilton', city: 'Boston' }
    ],
    orders: [
      { id: 101, customerID: 1, amount: 240 },
      { id: 102, customerID: 1, amount: 90 },
      { id: 103, customerID: 2, amount: 310 },
      { id: 104, customerID: 3, amount: 120 },
      { id: 105, customerID: 4, amount: 510 },
      { id: 106, customerID: null, amount: 75 }
    ],
    types: [
      { id: 'inner', label: 'INNER JOIN', sql: 'SELECT c.CustomerID, c.Name, o.OrderID, o.Amount\nFROM Customers AS c\nINNER JOIN Orders AS o ON o.CustomerID = c.CustomerID;', rule: 'Only rows that match on both sides. Customers without orders (Margaret) and the order without a customer (106) disappear.' },
      { id: 'left', label: 'LEFT JOIN', sql: 'SELECT c.CustomerID, c.Name, o.OrderID, o.Amount\nFROM Customers AS c\nLEFT JOIN Orders AS o ON o.CustomerID = c.CustomerID;', rule: 'Every left row is kept; right columns are NULL when there is no match (Margaret). Unmatched right rows (order 106) are still excluded.' },
      { id: 'right', label: 'RIGHT JOIN', sql: 'SELECT c.CustomerID, c.Name, o.OrderID, o.Amount\nFROM Customers AS c\nRIGHT JOIN Orders AS o ON o.CustomerID = c.CustomerID;', rule: 'Every right row is kept; left columns are NULL when there is no match. Order 106 now appears with NULL customer, while Margaret disappears.' },
      { id: 'full', label: 'FULL OUTER JOIN', sql: 'SELECT c.CustomerID, c.Name, o.OrderID, o.Amount\nFROM Customers AS c\nFULL OUTER JOIN Orders AS o ON o.CustomerID = c.CustomerID;', rule: 'Both sides are preserved: matched rows, unmatched customers (Margaret) and unmatched orders (106).' },
      { id: 'cross', label: 'CROSS JOIN', sql: 'SELECT c.CustomerID, c.Name, o.OrderID, o.Amount\nFROM Customers AS c\nCROSS JOIN Orders AS o;', rule: 'Every left row paired with every right row — 5 × 6 = 30 rows. No ON clause; the join condition, if any, belongs in WHERE. Use it for combinations, not lookups.' },
      { id: 'semi', label: 'SEMI JOIN (EXISTS)', sql: "SELECT c.CustomerID, c.Name\nFROM Customers AS c\nWHERE EXISTS (SELECT 1 FROM Orders AS o WHERE o.CustomerID = c.CustomerID);", rule: 'Returns each left row that has at least one match — once. Customers 1–4 appear; Margaret and the orphan order do not. No right columns returned.' },
      { id: 'anti', label: 'ANTI JOIN (NOT EXISTS)', sql: "SELECT c.CustomerID, c.Name\nFROM Customers AS c\nWHERE NOT EXISTS (SELECT 1 FROM Orders AS o WHERE o.CustomerID = c.CustomerID);", rule: 'Returns left rows with no match: only Margaret. NOT EXISTS is NULL-safe — unlike NOT IN, which would return nothing when the Orders.CustomerID list contains NULL.' }
    ]
  };

  /* ---------------- Vector Arena dataset ---------------- */
  DP.vectorData = {
    categories: {
      bikes: { name: 'Bikes', color: '#2348F5' },
      camping: { name: 'Camping', color: '#007E77' },
      climbing: { name: 'Climbing', color: '#6D3DE6' },
      water: { name: 'Water sports', color: '#0D8FD9' },
      running: { name: 'Running', color: '#D9720B' },
      fitness: { name: 'Fitness', color: '#C43D6B' }
    },
    docs: [
      { id: 1, label: 'Trail bike', cat: 'bikes', x: -29, y: 18 },
      { id: 2, label: 'Mountain bike', cat: 'bikes', x: -22, y: 13 },
      { id: 3, label: 'Gravel bike', cat: 'bikes', x: -27, y: 8 },
      { id: 4, label: 'Base camp tent', cat: 'camping', x: -4, y: 30 },
      { id: 5, label: 'Sleeping bag', cat: 'camping', x: 4, y: 36 },
      { id: 6, label: 'Camp stove', cat: 'camping', x: 6, y: 27 },
      { id: 7, label: 'Climbing rope', cat: 'climbing', x: 24, y: 17 },
      { id: 8, label: 'Climbing harness', cat: 'climbing', x: 30, y: 12 },
      { id: 9, label: 'Carabiner set', cat: 'climbing', x: 22, y: 9 },
      { id: 10, label: 'Kayak', cat: 'water', x: 29, y: -12 },
      { id: 11, label: 'Paddle board', cat: 'water', x: 23, y: -18 },
      { id: 12, label: 'Life jacket', cat: 'water', x: 31, y: -19 },
      { id: 13, label: 'Trail runners', cat: 'running', x: 3, y: -30 },
      { id: 14, label: 'Racing flats', cat: 'running', x: -4, y: -36 },
      { id: 15, label: 'Running vest', cat: 'running', x: 7, y: -24 },
      { id: 16, label: 'Yoga mat', cat: 'fitness', x: -27, y: -10 },
      { id: 17, label: 'Kettlebell', cat: 'fitness', x: -30, y: -18 },
      { id: 18, label: 'Resistance bands', cat: 'fitness', x: -22, y: -14 }
    ]
  };

  /* ---------------- Hybrid Search Lab dataset ---------------- */
  DP.hybridData = {
    stop: ['a', 'an', 'the', 'for', 'with', 'and', 'in', 'on', 'of', 'to', 'is', 'that', 'all', 'my', 'it', 'at', 'by', 'from', 'or'],
    docs: [
      { id: 1, title: 'TrailHead Daypack 20L', cat: 'Hiking', text: 'Lightweight daypack for long day hikes in warm weather, with hydration sleeve and breathable back panel.', vec: [0.82, 0.34] },
      { id: 2, title: 'Summit Shell Jacket', cat: 'Hiking', text: 'Waterproof breathable rain jacket for alpine hiking and wet mountain weather.', vec: [0.28, 0.90] },
      { id: 3, title: 'RidgeRunner Hiking Boots', cat: 'Footwear', text: 'Lightweight hiking boots for wet trails and rocky terrain with a grippy outsole and cushioned footbed.', vec: [0.92, 0.22] },
      { id: 4, title: 'BaseCamp Tent 2P', cat: 'Camping', text: 'Two-person camping tent with quick setup and a full-coverage rainfly for stormy nights.', vec: [0.12, 0.78] },
      { id: 5, title: 'CozyNest Sleeping Bag', cat: 'Camping', text: 'Insulated sleeping bag rated for freezing nights, packs small for backpacking trips.', vec: [0.08, 0.88] },
      { id: 6, title: 'HydroFlow Bottle 1L', cat: 'Hydration', text: 'Leak-proof insulated water bottle that keeps drinks cold all day on long hikes.', vec: [0.38, 0.60] },
      { id: 7, title: 'PolarPack Cooler 24', cat: 'Camping', text: 'Portable cooler keeps food and drinks cold for 24 hours on camping trips and picnics.', vec: [0.22, 0.64] },
      { id: 8, title: 'TrailGrip Trekking Poles', cat: 'Hiking', text: 'Adjustable carbon trekking poles with shock absorption for rocky hiking descents.', vec: [0.86, 0.12] },
      { id: 9, title: 'SunPeak Straw Hat', cat: 'Hiking', text: 'Wide-brim sun hat with UPF 50 fabric for hot summer trails.', vec: [0.56, 0.24] },
      { id: 10, title: 'CampStove Duo', cat: 'Camping', text: 'Compact camping stove that burns efficiently in windy conditions on cold mountain mornings.', vec: [0.16, 0.70] }
    ],
    queries: [
      { id: 'q1', text: 'comfortable footwear for wet mountain trails', vec: [0.88, 0.28] },
      { id: 'q2', text: 'keep drinks cold all day', vec: [0.30, 0.58] },
      { id: 'q3', text: 'insulated sleeping bag for freezing nights', vec: [0.08, 0.86] }
    ]
  };
})();
