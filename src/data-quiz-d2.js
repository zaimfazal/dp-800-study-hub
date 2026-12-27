/* Questions: Domain 2 — Secure, optimize, and deploy database solutions (18) */
(function () {
  const Q = window.DP.questions;

  Q.push(
    {
      id: "d2q01", domain: 2, topic: "Encryption", difficulty: "easy", type: "mc",
      prompt: "A hospital stores patient diagnoses in Azure SQL Database. Compliance requires that even database administrators running queries in the engine cannot read the plaintext of the Diagnosis column, while the client application can. Which feature should you use?",
      options: ["Transparent Data Encryption (TDE)", "Always Encrypted", "Dynamic Data Masking", "Row-Level Security"],
      answer: 1,
      explain: "Always Encrypted keeps the column encryption keys in the client driver (outside the database), so the engine only handles ciphertext and never sees plaintext — even during query processing. TDE encrypts data at rest but decrypts transparently for the engine, so DBAs can read data. DDM only alters returned values, and RLS filters rows rather than encrypting cells."
    },
    {
      id: "d2q02", domain: 2, topic: "Encryption", difficulty: "easy", type: "mc",
      prompt: "What does enabling Transparent Data Encryption (TDE) protect?",
      options: ["Database files, transaction log and backups at rest", "Individual columns from database administrators who can run SELECT", "Rows from users in other tenants", "The values returned to support staff in ad hoc queries"],
      answer: 0,
      explain: "TDE encrypts the database’s files, log and backups on disk using a database encryption key protected by a certificate or key in a key vault. The engine decrypts pages transparently for authorized queries, so it does not hide data from users or DBAs who can query the table and do not stop at DDM. That job belongs to Always Encrypted, RLS and DDM."
    },
    {
      id: "d2q03", domain: 2, topic: "Dynamic Data Masking", difficulty: "easy", type: "mc",
      prompt: "Support agents should see only the last four digits of CreditCardNumber when they query dbo.Customers; the stored data must remain unchanged. Which masking function fits?",
      options: ["default()", "email()", "partial(0, 'XXXX-XXXX-XXXX-', 4)", "random(1000, 9999)"],
      answer: 2,
      explain: "`partial(prefix, padding, suffix)` keeps the specified leading and trailing characters and replaces the middle with padding — `partial(0, 'XXXX-XXXX-XXXX-', 4)` shows only the final four digits. `default()` would replace the whole string with x’s, `email()` produces an email-shaped mask, and `random()` would return unrelated random digits."
    },
    {
      id: "d2q04", domain: 2, topic: "Row-Level Security", difficulty: "medium", type: "mc",
      prompt: "A multi-tenant application uses RLS with a filter predicate on TenantID. Testing shows a user can insert a row with a different tenant’s ID and then cannot see it again. Which addition best prevents the write?",
      options: ["A second filter predicate on the table", "A BLOCK predicate bound to the security policy", "Granting UNMASK to the application role", "Switching the application to READ COMMITTED SNAPSHOT"],
      answer: 1,
      explain: "Filter predicates silently hide rows from SELECT, UPDATE and DELETE. To reject writes that would violate the rule, add BLOCK predicates (BEFORE/AFTER INSERT, UPDATE, DELETE) to the security policy. Another filter predicate only hides more rows; UNMASK affects Dynamic Data Masking; isolation level is unrelated."
    },
    {
      id: "d2q05", domain: 2, topic: "Always Encrypted", difficulty: "medium", type: "mc",
      prompt: "Which statement correctly contrasts deterministic and randomized encryption in Always Encrypted?",
      options: ["Deterministic supports equality searches and joins but reveals when two rows have the same value; randomized does not", "Randomized supports equality joins; deterministic does not", "Both support range queries without secure enclaves", "Deterministic hides duplicate values; randomized leaks patterns"],
      answer: 0,
      explain: "Deterministic encryption always produces the same ciphertext for the same plaintext, so equality comparisons, joins and grouping work, but an observer can spot equal values. Randomized produces different ciphertext each time, which is more secure but blocks equality and grouping. Range and LIKE style operations require Always Encrypted with secure enclaves."
    },
    {
      id: "d2q06", domain: 2, topic: "Permissions", difficulty: "easy", type: "mc",
      prompt: "A role is granted SELECT on SCHEMA::Sales, and then DENY SELECT on dbo.EmployeeSalaries is issued to the same role. A member queries dbo.EmployeeSalaries. What happens?",
      options: ["The query succeeds because GRANT was issued on the wider schema", "The query fails because DENY overrides GRANT", "The query succeeds but rows are masked", "The result depends on which statement ran most recently"],
      answer: 1,
      explain: "In SQL Server’s permission model, DENY at any level overrides GRANT from a wider scope such as the schema. The user must be removed from the denied permission (or removed from the role) to regain access. Masking is a separate feature and does not apply here."
    },
    {
      id: "d2q07", domain: 2, topic: "Passwordless access", difficulty: "easy", type: "mc",
      prompt: "An Azure SQL Database must call an Azure OpenAI embedding model with no API key stored anywhere. Which approach follows Microsoft’s recommended passwordless pattern?",
      options: ["Store the API key in a database scoped credential using HTTPEndpointHeaders", "Create a database scoped credential for the resource’s managed identity and grant the identity Cognitive Services OpenAI User on the Azure OpenAI resource", "Hardcode the key in the stored procedure and mark it WITH ENCRYPTION", "Store the key in an application config file and pass it as a parameter to sp_invoke_external_rest_endpoint"],
      answer: 1,
      explain: "With a managed identity, Microsoft Entra ID issues tokens automatically: the database scoped credential uses `IDENTITY = 'Managed Identity'`, and the identity needs the `Cognitive Services OpenAI User` role on the Azure OpenAI resource. Keys are then unnecessary. Storing keys in T-SQL, views’ WITH ENCRYPTION (which is not even a valid proc hiding mechanism) or config files is less secure and harder to rotate."
    },
    {
      id: "d2q08", domain: 2, topic: "Auditing", difficulty: "easy", type: "mc",
      prompt: "Where can Azure SQL Database auditing write its logs?",
      options: ["Only to local files on the SQL Server host", "Azure Blob Storage, Log Analytics, or Event Hubs", "Only to the Windows Application event log", "Only to the tempdb system tables"],
      answer: 1,
      explain: "Azure SQL auditing can target Azure Blob Storage, Log Analytics workspaces or Event Hubs. On-premises SQL Server auditing uses files, the Windows Security log or the Application log. Azure SQL Database does not write audit files to a machine-local disk."
    },
    {
      id: "d2q09", domain: 2, topic: "GraphQL endpoint security", difficulty: "easy", type: "mc",
      prompt: "A Data API Builder GraphQL endpoint is going to production. Attackers should not be able to discover the full schema and available queries. Which configuration setting directly addresses the concern?",
      options: ["Set runtime.graphql.allow-introspection to false", "Set runtime.rest.enabled to false", "Set runtime.cache.ttl-seconds to 60", "Set runtime.graphql.path to '/graphql'"],
      answer: 0,
      explain: "GraphQL introspection lets clients query the schema itself. Disabling it in production (`allow-introspection: false`) prevents attackers from mapping the schema. Disabling REST does not affect GraphQL; cache TTL is about performance; the path is just a URL."
    },
    {
      id: "d2q10", domain: 2, topic: "Isolation levels", difficulty: "easy", type: "mc",
      prompt: "Which isolation level is the default for SQL Server and Azure SQL Database, prevents dirty reads, but still allows nonrepeatable reads and phantom reads?",
      options: ["READ UNCOMMITTED", "READ COMMITTED", "REPEATABLE READ", "SERIALIZABLE"],
      answer: 1,
      explain: "READ COMMITTED never reads uncommitted data (no dirty reads), but shared locks are released after each read, so a later statement can see changed (nonrepeatable) or new (phantom) rows. REPEATABLE READ holds read locks until transaction end, preventing nonrepeatable reads; SERIALIZABLE adds range locks against phantoms; READ UNCOMMITTED permits dirty reads."
    },
    {
      id: "d2q11", domain: 2, topic: "Row versioning", difficulty: "medium", type: "mc",
      prompt: "Which statement correctly distinguishes READ_COMMITTED_SNAPSHOT (RCSI) from SNAPSHOT isolation?",
      options: ["RCSI gives statement-level consistency for READ COMMITTED transactions and lets readers avoid blocking writers; SNAPSHOT gives transaction-level consistency and requires ALLOW_SNAPSHOT_ISOLATION ON", "RCSI gives transaction-level consistency; SNAPSHOT is statement-level", "Both require ALLOW_SNAPSHOT_ISOLATION, and RCSI is off by default in Azure SQL Database", "RCSI prevents phantom reads across statements in a transaction, while SNAPSHOT does not"],
      answer: 0,
      explain: "RCSI changes how READ COMMITTED works: each statement sees row versions as of the statement’s start, so readers do not block writers and writers do not block readers. SNAPSHOT isolation (enabled with `ALLOW_SNAPSHOT_ISOLATION ON`) makes every statement in a transaction see the database as it was at transaction start, preventing nonrepeatable and phantom reads — with update-conflict errors possible. RCSI is on by default in Azure SQL Database."
    },
    {
      id: "d2q12", domain: 2, topic: "Service tiers", difficulty: "medium", type: "mc",
      prompt: "A development database is used sporadically during business hours and sits idle at night and on weekends. The team wants compute to scale automatically with activity and pause when idle. Which compute option should they choose?",
      options: ["Business Critical with zone redundancy", "Serverless compute on General Purpose", "Hyperscale with named replicas", "DTU Premium"],
      answer: 1,
      explain: "Serverless compute (available in General Purpose) auto-scales vCores based on activity and auto-pauses during idle periods, paying only for storage while paused. Business Critical is for low-latency, high-IO workloads; Hyperscale is for very large databases and rapid scale-out; DTU tiers are provisioned and do not auto-pause."
    },
    {
      id: "d2q13", domain: 2, topic: "Query Store", difficulty: "medium", type: "mc",
      prompt: "After a deployment, a critical query in Azure SQL Database suddenly runs much slower. Query Store shows it previously ran with a good plan and now uses a different plan. You need to restore performance immediately without changing application code. What should you do?",
      options: ["Force the previous good plan in Query Store", "Drop the table’s clustered index so plans are rebuilt", "Set MAXDOP to 1 for the whole server", "Switch the database to READ UNCOMMITTED"],
      answer: 0,
      explain: "Query Store keeps the history of plans for a query. Plan forcing (`sp_query_store_force_plan`) makes the optimizer use the earlier good plan without changing the query text. That is the immediate mitigation; afterwards you can investigate root cause (statistics, data changes, parameter sniffing) with the Regressed Queries view."
    },
    {
      id: "d2q14", domain: 2, topic: "Blocking & DMVs", difficulty: "medium", type: "mc",
      prompt: "Users report that a report query is “stuck”. You query sys.dm_exec_requests and want to walk the blocking chain to its root — the session that is blocking others but is not itself blocked. Which condition identifies that head blocker among rows with blocking activity?",
      options: ["blocking_session_id IS NULL OR blocking_session_id = 0", "wait_time > 0", "blocking_session_id <> 0", "status = 'running'"],
      answer: 0,
      explain: "A row with `blocking_session_id = 0` (or NULL) is not waiting on anyone — it is the root of the chain. Rows with `blocking_session_id <> 0` are themselves blocked, so following `blocking_session_id` upward leads to the head blocker. Its `wait_type`, `wait_time` and statement text help you decide what to fix (often a long transaction or a sleeping session holding locks)."
    },
    {
      id: "d2q15", domain: 2, topic: "CI/CD pipeline", difficulty: "medium", type: "order",
      prompt: "Place the steps of a controlled SQL Database Projects deployment pipeline in order.",
      order: ["Developer commits declarative .sql changes on a feature branch", "Pull request runs dotnet build, which validates the project and produces a .dacpac", "SqlPackage Action:DeployReport previews the planned changes", "Production environment approval is granted", "SqlPackage Action:Publish applies the difference to the target database"],
      explain: "Declarative project changes live in Git. CI builds the project into a `.dacpac`, catching syntax and unresolved references before merge. Before publishing, `SqlPackage /Action:DeployReport` previews what will change. A gated environment requires human approval, and only then does `SqlPackage /Action:Publish` apply the diff. Reviewing the preview before approval matters most for DROP/ALTER operations."
    },
    {
      id: "d2q16", domain: 2, topic: "Change handling", difficulty: "medium", type: "mc",
      prompt: "A fraud-monitoring process must capture every insert, update and delete on dbo.Orders, including the before and after values of each changed row, and process them asynchronously. Which mechanism should you use?",
      options: ["Change Tracking", "Change Data Capture (CDC)", "A simple AFTER trigger that writes only the new row", "READ COMMITTED SNAPSHOT"],
      answer: 1,
      explain: "Change Tracking records only that a row changed plus minimal net-change info (and needs a primary key) — no old values. CDC captures the changed rows with before-and-after column values in change tables, populated asynchronously, which fits this requirement. A trigger writing only the new row loses the old value and runs synchronously; RCSI is an isolation setting."
    },
    {
      id: "d2q17", domain: 2, topic: "Data API Builder", difficulty: "medium", type: "mc",
      prompt: "You configure a Data API Builder entity whose source is a SQL view named vw_ActiveOrders. REST and GraphQL requests fail or behave unpredictably because DAB cannot find a key. What is the required fix in dab-config.json?",
      options: ["Add key-fields to the entity configuration naming a column (or columns) that uniquely identify a view row", "Change the source type from view to stored procedure", "Remove the permissions section for anonymous users", "Set runtime.rest.enabled to false"],
      answer: 0,
      explain: "DAB cannot infer a primary key for a view, and REST/GraphQL need one for addressing single items ([...]/id) and pagination. Listing `key-fields` in the entity tells DAB which view column(s) act as the key and makes the view read-only entity expose correctly. Stored procedures are a different source type with execute-style actions; permissions configure authorization rather than key inference."
    },
    {
      id: "d2q18", domain: 2, topic: "Permission scopes", difficulty: "easy", type: "order",
      prompt: "Place the SQL Server permission scopes from broadest to narrowest.",
      order: ["Server", "Database", "Schema", "Object"],
      explain: "Permissions flow downward from server → database → schema → object. Granting at a broader scope applies to all lower scopes, including objects created later (for example `GRANT SELECT ON SCHEMA::Sales` covers new tables), while DENY at any lower scope overrides a broader GRANT. Granting at the narrowest scope the role needs keeps least privilege."
    }
  );
})();
