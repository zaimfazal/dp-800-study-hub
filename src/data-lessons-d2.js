/* Lessons: Domain 2 — Secure, optimize, and deploy database solutions */
(function () {
  const L = window.DP.lessons;
  const R = String.raw;

  L.push({
    id: "l09", domain: 2, title: "Encryption, dynamic masking & row-level security", minutes: 42,
    module: "security", tags: ["encryption", "always encrypted", "tde", "dynamic data masking", "rls", "row-level security"],
    hook: "Three layers, three jobs: make stored data unreadable, hide values from the presentation layer, and filter which rows a user can ever reach.",
    body: [
      { h: "Encryption: pick the layer that matches the threat", table: {
        head: ["Layer", "What is protected", "Who can still read plaintext?", "App changes?"],
        rows: [
          ["TDE (Transparent Data Encryption)", "Database files, transaction log and backups at rest", "The database engine; DBAs and anyone with query access", "None — encrypted transparently; database encryption key protected by a certificate or managed key"],
          ["Column-level encryption", "Specific columns, encrypted/decrypted explicitly in T-SQL or the app", "Anyone who can run the decrypt call or has the key", "Explicit encrypt/decrypt calls; key management is on you"],
          ["Always Encrypted", "Sensitive columns end-to-end, including while the engine processes queries", "Only the client driver holding the column master key — the database engine never sees plaintext", "Client driver + connection setting; keys live outside the engine (Key Vault / certificate store)"]
        ]
      }},
      { label: "TDE on SQL Server (Azure SQL enables TDE by default)", code: R`CREATE DATABASE ENCRYPTION KEY
  WITH ALGORITHM = AES_256
  ENCRYPTION BY SERVER CERTIFICATE TDECert;

ALTER DATABASE Sales SET ENCRYPTION ON;`},
      { note: { tone: "exam", title: "Always Encrypted column types", text: "**Deterministic** encryption gives the same ciphertext for the same value: equality, joins and grouping work, but patterns leak. **Randomized** is safer but cannot be searched with equality. Rich operations (range, LIKE) need Always Encrypted with secure enclaves." } },
      { h: "Dynamic Data Masking (DDM): presentation-layer camouflage", p: "DDM rewrites values in query results for users without `UNMASK`, without changing stored data or the application. The data remains encrypted-or-plain in storage, so DDM is not an encryption feature.", ul: [
        "`default()` → strings show `XXXX`, numbers 0, dates 1900-01-01.",
        "`email()` → first character + `XXX@XXXX.<suffix>`.",
        "`random(1, 100)` → a random number in the range on each query.",
        "`partial(prefix, \"padding\", suffix)` → keeps chosen leading/trailing characters, e.g. the last four digits of a card."
      ]},
      { label: "Mask columns, then unmask by permission", code: R`CREATE TABLE dbo.Customers (
  CustomerID       int PRIMARY KEY,
  Email            varchar(100) MASKED WITH (FUNCTION = 'email()'),
  CreditCardNumber varchar(19)  MASKED WITH (FUNCTION = 'partial(0, "XXXX-XXXX-XXXX-", 4)'),
  SSN              char(11)     MASKED WITH (FUNCTION = 'default()')
);

-- A user who queries the table sees masked values.
GRANT SELECT ON dbo.Customers TO SupportViewer;

-- A trusted role can see real values (column-level UNMASK from SQL Server 2022)
GRANT UNMASK ON dbo.Customers(CreditCardNumber) TO FraudAnalyst;`},
      { h: "Row-Level Security (RLS): filter rows, block bad writes", p: "RLS is an inline table-valued predicate function plus a security policy. The predicate returns a row when access is allowed; the policy binds it to tables.", ul: [
        "A **filter predicate** silently removes unauthorized rows from SELECT, UPDATE and DELETE. Users see fewer rows, not an error.",
        "A **block predicate** raises an error when an INSERT, UPDATE or DELETE would violate the predicate — essential so users cannot create rows they then cannot see.",
        "Predicates usually read the caller’s context from `SESSION_CONTEXT`, `USER_NAME()` or role membership. The app sets session context on the connection.",
        "An RLS policy is evaluated in the database for every query, including ad hoc tools — unlike an application WHERE clause."
      ]},
      { label: "Tenant isolation with a filter + block predicate", code: R`CREATE SCHEMA Security;
GO
CREATE FUNCTION Security.fn_TenantAccessPredicate (@TenantID int)
RETURNS TABLE
WITH SCHEMABINDING
AS
RETURN
    SELECT 1 AS Result
    WHERE @TenantID = CAST(SESSION_CONTEXT(N'TenantID') AS int);
GO
CREATE SECURITY POLICY TenantSecurityPolicy
    ADD FILTER PREDICATE Security.fn_TenantAccessPredicate(TenantID) ON dbo.Orders,
    ADD BLOCK PREDICATE  Security.fn_TenantAccessPredicate(TenantID) ON dbo.Orders AFTER INSERT,
    ADD BLOCK PREDICATE  Security.fn_TenantAccessPredicate(TenantID) ON dbo.Orders AFTER UPDATE
WITH (STATE = ON);
GO

-- The application sets the context per connection before querying
EXEC sys.sp_set_session_context @key = N'TenantID', @value = 7, @read_only = 1;`},
      { note: { tone: "trap", title: "Same table, different hooks", text: "DDM hides cell values, RLS hides rows, encryption protects data at rest or end-to-end. Scenario questions usually point at the threat — “DBA must not read it” → Always Encrypted; “support must see masked card numbers” → DDM; “tenants must only see their own orders” → RLS." } }
    ],
    traps: [
      { t: "DDM is encryption", d: "It only changes returned values. A user who can read the column through other means can infer data; combine with encryption for real protection." },
      { t: "RLS alone is enough for a multi-tenant app", d: "Use filter AND block predicates, set session context safely, and test write paths." },
      { t: "TDE stops DBAs from seeing data", d: "TDE decrypts transparently for the engine and authorized users. Always Encrypted keeps keys in the client." },
      { t: "Randomized Always Encrypted supports everything", d: "Randomized columns do not support equality, grouping or joins; deterministic does but leaks value patterns." }
    ],
    checklist: ["Pick TDE, column-level encryption or Always Encrypted from a threat scenario", "Apply all four masking functions and grant UNMASK selectively", "Write an RLS predicate + policy with filter and block predicates", "Explain what each control does and does not protect"]
  });

  L.push({
    id: "l10", domain: 2, title: "Permissions, passwordless access, auditing & secure endpoints", minutes: 45,
    module: "security", tags: ["permissions", "grant", "deny", "managed identity", "auditing", "dab", "graphql", "mcp"],
    hook: "Least privilege is a path, not a single GRANT: object permissions, passwordless identities, an audit trail and tightly scoped data APIs.",
    body: [
      { h: "Permissions cascade — until a DENY stops them", p: "Permissions flow from server → database → schema → object. `GRANT` gives a permission; `REVOKE` removes a grant; `DENY` explicitly blocks and overrides grants at lower levels. Put users in database roles, grant to roles, and grant on schemas when every object (including future ones) should be accessible.", label: "Schema grant, object deny, role membership", code: R`CREATE ROLE SalesAnalyst;

GRANT SELECT ON SCHEMA::Sales TO SalesAnalyst;      -- tables/views in Sales, including future ones
DENY  SELECT ON dbo.EmployeeSalaries TO SalesAnalyst; -- DENY overrides the schema GRANT
GRANT EXECUTE ON SCHEMA::Reports TO SalesAnalyst;

ALTER ROLE SalesAnalyst ADD MEMBER [ana@contoso.com];`},
      { h: "Passwordless access with Microsoft Entra ID", ul: [
        "Azure SQL supports Entra ID principals: users, groups, managed identities (system- or user-assigned) and service principals. App connection strings carry no password.",
        "Create a database user for the identity and add it to a role: `CREATE USER [orders-app-mi] FROM EXTERNAL PROVIDER; ALTER ROLE db_datareader ADD MEMBER [orders-app-mi];` — prefer a custom role with only what the app needs.",
        "Use **Managed Identity** for Azure-hosted apps and for database features that call Azure services (AI model endpoints, external REST calls). The identity is granted a role on the target resource (for example, `Cognitive Services OpenAI User`).",
        "Never put a key in source control. When an API key is unavoidable, store it in Azure Key Vault or a secret store and reference it through a database-scoped credential — and rotate it."
      ]},
      { h: "Auditing: accountability trails", table: {
        head: ["Platform", "Audit destinations", "How it is configured"],
        rows: [
          ["SQL Server", "Files, Windows Security log, Windows Application log", "Server audit (where) + server/database audit specification (what) built on Extended Events"],
          ["Azure SQL Database", "Azure Blob Storage, Log Analytics, Event Hubs", "Auditing policy at server or database level; managed by the service"],
          ["SQL database in Microsoft Fabric", "Fabric activity logging and Microsoft Purview", "Platform-level activity logs"]
        ]
      }},
      { label: "SQL Server audit + database audit specification", code: R`CREATE SERVER AUDIT SecurityAudit
TO FILE (FILEPATH = 'C:\AuditLogs\', MAXSIZE = 100 MB, MAX_ROLLOVER_FILES = 10)
WITH (QUEUE_DELAY = 1000, ON_FAILURE = CONTINUE);
GO
CREATE DATABASE AUDIT SPECIFICATION SalesAudit
FOR SERVER AUDIT SecurityAudit
ADD SELECT, UPDATE ON OBJECT::Sales.Customers BY PUBLIC;
GO
ALTER SERVER AUDIT SecurityAudit WITH (STATE = ON);`},
      { note: { tone: "trap", title: "Auditing is not a security control", text: "It records what happened; it does not stop it. Plan what to capture, where logs live and how long to retain them — storage choices affect cost and compliance." } },
      { h: "Secure model endpoints", ul: [
        "Prefer a managed identity → database-scoped credential for `sp_invoke_external_rest_endpoint` and `CREATE EXTERNAL MODEL`. Grant the identity the narrow AI role (for example, `Cognitive Services OpenAI User`).",
        "Grant `EXECUTE ANY EXTERNAL ENDPOINT` only to the procedures/users that need to call out. Limit outbound access (allowed domains, private endpoints, firewall).",
        "Validate and parameterize anything that flows into a prompt or URL. Log calls and monitor cost — every call can cost money and move data out.",
        "Least privilege applies to the model workflow too: the app reading embeddings needs SELECT on the table, not ALTER or CONTROL."
      ]},
      { h: "Secure GraphQL, REST and MCP endpoints", p: "Data API Builder (DAB) makes REST and GraphQL endpoints from JSON config. Security is also configuration: authenticate callers, give entities permissions per role (nothing is exposed without them), and apply database policies for row-level filtering. Disable GraphQL introspection in production so attackers cannot map the schema.", label: "DAB config: auth, no introspection, read-only anonymous role with row policy", code: R`{
  "runtime": {
    "rest": { "enabled": true },
    "graphql": { "enabled": true, "path": "/graphql", "allow-introspection": false }
  },
  "authentication": {
    "provider": "AzureAD",
    "jwt": {
      "audience": "api://my-graphql-api",
      "issuer": "https://login.microsoftonline.com/{tenant-id}/v2.0"
    }
  },
  "entities": {
    "Product": {
      "source": { "object": "dbo.Products", "type": "table" },
      "permissions": [
        {
          "role": "anonymous",
          "actions": [
            { "action": "read", "policy": { "database": "@item.IsPublic eq true" } }
          ]
        },
        { "role": "inventory-manager", "actions": ["create", "read", "update"] }
      ]
    }
  }
}`},
      { ul: [
        "**REST:** authenticate every request, authorize each entity/action, validate input, and avoid exposing raw tables with sensitive columns — use a view or field mappings.",
        "**GraphQL:** along with disabling introspection, limit query depth/complexity, and configure entity relationships deliberately so clients cannot traverse into data they should not see.",
        "**MCP:** treat an MCP server like a new data API for AI agents. Scope the config to only the objects needed, use a dedicated identity (read-only where possible), authenticate with Entra ID, and review tool calls. Assume text retrieved from the database can contain prompt-injection content."
      ]}
    ],
    traps: [
      { t: "DENY and GRANT cancel out", d: "DENY wins over GRANT at the same or lower scope. Remove the DENY instead of adding another GRANT." },
      { t: "Give the app db_owner", d: "Applications use custom roles with SELECT/EXECUTE only. Keep db_owner for deployment and administration." },
      { t: "Auditing stops attacks", d: "It detects and records. Prevention comes from permissions, encryption, RLS/DDM and endpoint configuration." },
      { t: "DAB exposes all tables by default", d: "Only entities in the config exist, and an entity needs an explicit permission for each role." },
      { t: "GraphQL introspection should stay on", d: "It is a development aid. Turn it off in production; use query depth limits and authorization." }
    ],
    checklist: ["Grant and deny at the right scope using roles", "Explain Entra ID authentication and managed identity for apps and AI calls", "Choose an audit destination and configure a server audit", "Secure REST, GraphQL and MCP endpoints with authentication, authorization and least privilege"]
  });

  L.push({
    id: "l11", domain: 2, title: "Performance configurations & isolation levels", minutes: 40,
    module: "performance", tags: ["azure sql", "vcore", "dtu", "serverless", "isolation", "rcsi", "snapshot", "locking"],
    hook: "Before tuning a query, choose the right engine size — then decide how much inconsistency your transactions can tolerate.",
    body: [
      { h: "Azure SQL Database configurations", p: "The resource model sets what you pay for and how much control you have.", cols: [
        { h: "vCore", p: "Choose virtual cores, memory, hardware generation, service tier and compute tier independently. Maps cleanly from on-premises; supports Azure Hybrid Benefit and reserved instances.", tone: "cobalt" },
        { h: "DTU", p: "A bundled unit of compute, memory, IO and storage. Simpler to pick (Basic/Standard/Premium tiers), less control. Good for predictable, smaller workloads.", tone: "none" }
      ]},
      { table: {
        head: ["Service tier (vCore)", "Best for", "Key traits"],
        rows: [
          ["General Purpose", "Most business workloads", "Remote premium storage, broad compute range; supports serverless compute that auto-scales and auto-pauses"],
          ["Business Critical", "Low-latency, high-IO OLTP", "Local SSD, in-memory OLTP, built-in readable secondary; sub-2 ms latency profile"],
          ["Hyperscale", "Very large or fast-growing databases", "Decoupled storage and compute, rapid scale-out, multiple read replicas, no practical storage limit"],
          ["Serverless (within GP)", "Intermittent or unpredictable use", "Auto-scales vCores and auto-pauses when idle; pay per second — not for steady peak loads"]
        ]
      }},
      { p: "Two server knobs show up in tuning questions: `MAXDOP 8` is the documented safe starting point for most workloads, and upgrading the database compatibility level unlocks newer intelligent query processing features. `OPTIMIZE_FOR_AD_HOC_WORKLOADS` keeps the plan cache cleaner, and accelerated database recovery (ADR) stores persistent versions — monitor `sys.dm_tran_persistent_version_store_stats` in write-heavy systems." },
      { h: "Isolation levels: consistency vs concurrency", table: {
        head: ["Level", "Prevents", "Still possible", "Notes"],
        rows: [
          ["READ UNCOMMITTED", "Nothing", "Dirty, nonrepeatable, phantom reads", "No shared locks on reads; fastest and riskiest (NOLOCK-style). Only for rough results."],
          ["READ COMMITTED", "Dirty reads", "Nonrepeatable and phantom reads", "Default. Shared locks are released right after each read."],
          ["REPEATABLE READ", "Dirty + nonrepeatable reads", "Phantom reads", "Holds shared locks on rows it read until transaction end."],
          ["SERIALIZABLE", "All three", "— (more blocking, deadlocks)", "Range locks on the searched range; reserve for cases where phantoms break business logic."],
          ["SNAPSHOT", "Dirty, nonrepeatable, phantom reads in a transaction", "Write conflicts (update conflict error 3960)", "Row-versioning at transaction level; must be enabled: `ALLOW_SNAPSHOT_ISOLATION ON`."],
          ["READ COMMITTED SNAPSHOT (RCSI)", "Dirty reads; reads don’t block writers", "Nonrepeatable/phantom reads across statements in one transaction", "Statement-level row versions. ON by default in Azure SQL Database; enable with `READ_COMMITTED_SNAPSHOT ON` in SQL Server."]
        ]
      }},
      { label: "Row-versioning settings and isolation level", code: R`-- SQL Server (Azure SQL Database has RCSI on by default)
ALTER DATABASE Sales SET READ_COMMITTED_SNAPSHOT ON;
ALTER DATABASE Sales SET ALLOW_SNAPSHOT_ISOLATION ON;
GO

SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;
BEGIN TRANSACTION;
    SELECT CustomerID, TotalAmount FROM Sales.Orders WHERE CustomerID = 42;
    -- rows read here cannot be changed by others until COMMIT
COMMIT TRANSACTION;`},
      { note: { tone: "tip", title: "Azure SQL defaults are the examiner’s favorite", text: "RCSI + optimized locking (row/page locks released as soon as each row is updated) give the best general balance in Azure SQL Database. Choose SERIALIZABLE only when phantom reads would corrupt business logic." } }
    ],
    traps: [
      { t: "SERIALIZABLE is the safest default", d: "It prevents phantoms but adds range-lock blocking and deadlocks. Prefer RCSI/SNAPSHOT for read-heavy workloads." },
      { t: "RCSI equals SNAPSHOT isolation", d: "RCSI is statement-level and changes READ COMMITTED. SNAPSHOT is transaction-level and needs ALLOW_SNAPSHOT_ISOLATION." },
      { t: "Serverless for constant heavy load", d: "Serverless is for intermittent work with auto-pause; provisioned compute is for steady predictable demand." },
      { t: "NOLOCK for reports is harmless", d: "READ UNCOMMITTED / NOLOCK can return dirty, missing or duplicated rows. Use RCSI or SNAPSHOT instead." }
    ],
    checklist: ["Recommend vCore vs DTU, and GP vs Business Critical vs Hyperscale vs serverless", "Complete the isolation-level prevention matrix", "Explain RCSI, SNAPSHOT and optimized locking"]
  });

  L.push({
    id: "l12", domain: 2, title: "Execution plans, DMVs, Query Store & deadlocks", minutes: 42,
    module: "performance", tags: ["execution plan", "dmv", "query store", "blocking", "deadlock", "plan forcing"],
    hook: "Read the plan to see why the engine chose a strategy, use DMVs to find the worst offenders, and use Query Store to catch regressions after a deploy.",
    body: [
      { h: "Reading an execution plan", ul: [
        "**Estimated plan** shows the optimizer’s choice. The **actual plan** adds runtime row counts, warnings and resource use — compare estimated vs actual rows to find bad cardinality estimates.",
        "**Seeks vs scans:** an index seek touches only matching pages (usually good); a scan reads everything. A **Key Lookup** means a nonclustered seek had to fetch more columns — fix with a covering index (`INCLUDE`) or better key.",
        "**Joins:** Nested Loops suit small outer inputs; Hash Match suits large unsorted inputs; Merge Join needs sorted inputs. Warning signs include implicit conversions, spills and missing statistics.",
        "Read the plan from the data sources (right) to the final SELECT (left). The thickness of arrows shows relative row counts."
      ]},
      { h: "DMVs: find the expensive work first", table: {
        head: ["DMV / view", "Answers", "How to use it"],
        rows: [
          ["`sys.dm_exec_query_stats`", "Which cached queries used the most CPU, reads and time since cached?", "Join with `sys.dm_exec_sql_text` and `sys.dm_exec_query_plan`; weigh average cost AND execution count"],
          ["`sys.dm_exec_requests`", "What is running right now; who is blocking whom?", "Filter `blocking_session_id <> 0` or order by `wait_time`; inspect `wait_type`, `status`, `cpu_time`"],
          ["Missing index DMVs", "Which indexes the optimizer suggests", "`sys.dm_db_missing_index_details` + group stats/columns; treat as candidates, not orders"],
          ["`sys.dm_db_index_usage_stats`", "Which indexes are read vs updated?", "Spot unused or write-heavy indexes"],
          ["`sys.dm_exec_sessions`", "Session state and open transactions", "Find sleeping sessions with uncommitted work"]
        ]
      }},
      { label: "Top CPU queries in the plan cache", code: R`SELECT TOP (10)
       qs.execution_count,
       qs.total_worker_time / 1000 AS TotalCpuMs,
       qs.total_elapsed_time / 1000 AS TotalElapsedMs,
       qs.total_logical_reads AS TotalReads,
       qs.total_worker_time / NULLIF(qs.execution_count, 0) / 1000 AS AvgCpuMs,
       t.text AS QueryText,
       qp.query_plan
FROM sys.dm_exec_query_stats AS qs
CROSS APPLY sys.dm_exec_sql_text(qs.sql_handle) AS t
CROSS APPLY sys.dm_exec_query_plan(qs.plan_handle) AS qp
ORDER BY qs.total_worker_time DESC;`},
      { h: "Query Store: telemetry that survives restarts", p: "Query Store records query text, plans and runtime statistics over time. It is enabled by default in Azure SQL Database. Use the **Regressed Queries** view after every deployment to catch plans that became slower.", ul: [
        "**Plan forcing** pins a query to a known-good plan immediately — no application change. `sys.sp_query_store_force_plan @query_id = 42, @plan_id = 9;`",
        "**Query Store hints** attach an OPTION clause to a query without editing its text: `EXEC sys.sp_query_store_set_hints @query_id = 42, @hints = N'OPTION (RECOMPILE)';`",
        "**Query Performance Insight** in the Azure portal visualises Query Store’s top resource-consuming queries for teams working in the portal.",
        "Automatic tuning can detect plan regressions and apply fixes such as forcing the last good plan."
      ]},
      { h: "Blocking and deadlocks", p: "Blocking is normal locking behavior; long blocking chains hurt users. Find the **head blocker** — the session with `blocking_session_id = 0` that others wait on — by walking `sys.dm_exec_requests` back to its root. Common causes are long transactions, sleeping sessions with open transactions (application bug) and orphaned connections.", label: "Current blocking chains", code: R`SELECT r.session_id,
       r.blocking_session_id,
       r.status,
       r.wait_type,
       r.wait_time,
       r.command,
       t.text AS QueryText
FROM sys.dm_exec_requests AS r
CROSS APPLY sys.dm_exec_sql_text(r.sql_handle) AS t
WHERE r.blocking_session_id <> 0;`},
      { ul: [
        "A **deadlock** is a cycle: each transaction holds a lock the other needs. The engine detects it, chooses the **least expensive victim**, rolls it back and returns **error 1205**. Capture deadlock graphs with Extended Events (`xml_deadlock_report`).",
        "Prevent deadlocks: keep transactions short, use `SET XACT_ABORT ON`, access objects in the same order everywhere, add helpful indexes, and prefer row-versioning isolation. Add retry logic for 1205 in the application.",
        "`KILL <session_id>` stops a blocker, but investigate first: killing a long transaction can itself cause a lengthy rollback."
      ]},
      { note: { tone: "trap", title: "Total cost hides the truth", text: "A high-total-CPU query may simply run often. Compare average cost, total cost and execution count before choosing what to tune." } }
    ],
    traps: [
      { t: "Deadlock victim is the newest transaction", d: "The engine picks the least expensive transaction to roll back. Handle 1205 with retries." },
      { t: "Create every missing index", d: "Missing index suggestions are candidates; duplicated indexes and extra write cost can make things worse." },
      { t: "KILL the head blocker immediately", d: "Diagnose the root cause (open transaction, bad pattern) and kill only when necessary." },
      { t: "Query Store hints edit the query", d: "Hints and plan forcing change behavior without changing application code; force the last known good plan for immediate relief." }
    ],
    checklist: ["Explain sees, scans, key lookups and estimate mismatches", "Query query stats and current blocking from DMVs", "Use Query Store Regressed Queries, plan forcing and hints", "Describe deadlock prevention and retry for error 1205"]
  });

  L.push({
    id: "l13", domain: 2, title: "CI/CD with SQL Database Projects", minutes: 45,
    module: "cicd", tags: ["sql database project", "dacpac", "sqlpackage", "schema drift", "github actions", "unit tests", "codeowners"],
    hook: "Put the database schema in Git, build it like code, review the diff, and let the pipeline ship only what passed.",
    body: [
      { h: "SQL Database Projects: declarative schema as code", ul: [
        "Every database object lives in its own `.sql` file: `CREATE TABLE`, `CREATE VIEW`, `CREATE PROCEDURE`. Project settings define the target platform and build options.",
        "**Build** validates T-SQL syntax and object references against that target and compiles everything into one `.dacpac` artifact.",
        "The modern **SDK-style** project uses the `Microsoft.Build.Sql` SDK: `.sqlproj`, builds with `dotnet build` on .NET 8+, cross-platform, supports NuGet and includes `.sql` files by default.",
        "**SqlPackage** compares the `.dacpac` with the live database and generates the deployment script. `DeployReport` previews planned operations; `Publish` applies them; `Script` writes the SQL."
      ]},
      { flow: [{ t: "Declarative .sql files", tone: "cobalt" }, { t: "dotnet build → .dacpac", tone: "hot" }, { t: "SqlPackage compare", tone: "cobalt" }, { t: "DeployReport preview", tone: "" }, { t: "Publish to target", tone: "lime" }], h: "From source to database", p: "The same `.dacpac` moves through dev, test and production; each environment only applies the difference." },
      { label: "Build, preview and publish", code: R`dotnet build .\SalesDb\SalesDb.sqlproj -c Release
# -> .\SalesDb\bin\Release\SalesDb.dacpac

SqlPackage /Action:DeployReport ^
  /SourceFile:.\SalesDb\bin\Release\SalesDb.dacpac ^
  /TargetConnectionString:"Server=tcp:srv.database.windows.net;Database=Sales;" ^
  /OutputPath:.\artifacts\deploy-report.xml

SqlPackage /Action:Publish ^
  /SourceFile:.\SalesDb\bin\Release\SalesDb.dacpac ^
  /TargetConnectionString:"..."`},
      { h: "Source control and reference data", ul: [
        "Initialize Git at the solution level and ignore outputs: `bin/`, `obj/` and `*.dacpac`. Organize folders by object type (Tables, Views, Procedures, Security).",
        "**Pre-deployment** and **post-deployment** scripts run around the generated deployment plan. Static/reference data belongs in a post-deployment script, included with SQLCMD `:r` so each table has its own file.",
        "Write data scripts to be idempotent with `MERGE` (insert/update/delete if missing) or `IF NOT EXISTS`, because they run on every deployment.",
        "Exclude helper data scripts from the build with `Build Remove` and `None Include` in the `.sqlproj`; otherwise the build treats them as schema."
      ]},
      { h: "Branches, pull requests and conflict resolution", ul: [
        "Use short-lived feature branches. Open a pull request and make `dotnet build` a PR check so broken references never merge.",
        "T-SQL diffs are readable because each object is a small file. Resolve merge conflicts per object, then rebuild to prove every reference still resolves.",
        "Branch policies protect `main`: required reviewers, minimum review count, linked work items, and no direct pushes."
      ]},
      { h: "Schema drift: when production changes without Git", ul: [
        "Drift comes from hotfixes, manual edits, or deployments from someone’s laptop. The live database no longer matches the project, so the next deployment may overwrite or drop objects unexpectedly.",
        "Detect drift continuously: schedule `SqlPackage /Action:Extract` to pull the live database into a project, compare it with the repository, or use the schema comparison tool in SSDT/VS Code with saved `.scmp` settings. `SqlPackage` also offers a drift report for registered databases.",
        "Resolve by choosing a source of truth for each difference (pull the change into the repo, or push the project version), then deploy through the pipeline. Always inspect the `DeployReport` for `CREATE`, `ALTER` and `DROP` before production."
      ]},
      { h: "Pipelines, secrets and deployment controls", ul: [
        "GitHub Actions uses `azure/sql-action` to deploy `.dacpac` files; Azure DevOps uses the `SqlAzureDacpacDeployment` task. Both build first, then deploy.",
        "Secrets belong in repository or environment secrets, or Azure Key Vault — never in YAML. Prefer passwordless OIDC federation to Azure so no stored cloud password exists; reference `${{ secrets.* }}` or environment variables.",
        "Gate production with environment protection rules and required reviewers, deployment branch restrictions, and `CODEOWNERS` so the right people must approve database changes.",
        "Run tests in CI before deployment so a failure blocks the release."
      ]},
      { label: "GitHub Actions shape (illustrative)", code: R`name: sql-deploy
on:
  push:
    branches: [ main ]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-dotnet@v4
        with:
          dotnet-version: 8.0.x
      - run: dotnet build ./SalesDb/SalesDb.sqlproj -c Release

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: production          # add required reviewers in repo settings
    permissions:
      id-token: write                 # OIDC federated login, no stored password
      contents: read
    steps:
      - uses: actions/checkout@v4
      - uses: azure/login@v2
        with:
          client-id: <app-registration-client-id>
          tenant-id: <tenant-id>
          subscription-id: <subscription-id>
      - uses: azure/sql-action@v2
        with:
          connection-string: <from Key Vault or environment secret>
          path: ./SalesDb/bin/Release/SalesDb.dacpac
          action: publish`},
      { h: "Testing strategy: three layers", table: {
        head: ["Layer", "What it proves", "Examples"],
        rows: [
          ["Build validation", "Syntax and references are valid for the target platform", "`dotnet build` fails on a missing table referenced by a view"],
          ["SQL Server unit tests", "A procedure/function returns the expected result", "Test conditions: Row Count, Scalar Value, Expected Schema; `ExpectedSqlException` for error paths; arranged as pre-action, test action, post-action"],
          ["Integration tests", "End-to-end workflows against a real database in CI", "Deploy dacpac to a container/dev database, call the API or procedure, assert data"]
        ]
      }}
    ],
    traps: [
      { t: ".dacpac belongs in Git", d: "It is a build output. Ignore bin/, obj/ and *.dacpac and build in CI." },
      { t: "Reference data in a normal table script", d: "Put it in a post-deployment script; make it idempotent with MERGE so every deploy is safe." },
      { t: "Only test happy paths", d: "Use ExpectedSqlException and negative cases for error-handling paths." },
      { t: "Deploy straight to prod after merge", d: "Preview with DeployReport, require approvals for the production environment, and restrict which branches can deploy." },
      { t: "Connection strings in YAML are fine if the repo is private", d: "Use secrets/Key Vault and OIDC federation; secrets in YAML leak through history and logs." }
    ],
    checklist: ["Describe .sqlproj → .dacpac → SqlPackage deployment", "Manage reference data with pre/post-deployment scripts and MERGE", "Detect and resolve schema drift", "Design a pipeline with secrets, OIDC, approvals, CODEOWNERS and tests"]
  });

  L.push({
    id: "l14", domain: 2, title: "Data API Builder, monitoring & change events", minutes: 45,
    module: "azure", tags: ["data api builder", "dab", "rest", "graphql", "mcp", "azure monitor", "application insights", "cdc", "change tracking", "event-driven"],
    hook: "One JSON file turns tables, views and procedures into REST and GraphQL. Azure Monitor shows what happened. Change feeds tell downstream systems what changed.",
    body: [
      { h: "Data API Builder (DAB): config-driven APIs", p: "DAB is an open-source, cross-platform engine that exposes database objects as REST and GraphQL endpoints (and, in recent versions, MCP tools) without custom API code. One JSON file defines everything.", ul: [
        "`data-source`: database type (`mssql`, `postgresql`, etc.) and connection string. Use `@env('SQL_CONNECTION_STRING')` and never commit the value.",
        "`runtime`: enable REST and/or GraphQL, set paths, CORS, caching (`ttl-seconds`), authentication, and request limits.",
        "`entities`: each entity maps a source object (table, view or stored procedure), optional field mappings, permissions, and relationships. REST paths look like `/api/Product`; GraphQL exposes `product` / `products`.",
        "**Permissions are explicit.** Each role lists allowed actions (`create`, `read`, `update`, `delete`, `execute`, or `*`). There is no access without a matching role. Database policies can add row-level filters.",
        "**Views** need `key-fields` (DAB cannot infer a key). **Stored procedures** are exposed with parameter definitions, usually as GraphQL mutations and REST POST/PUT.",
        "**Relationships** let GraphQL clients nest related entities in one query (`product { category { name } }`), cutting round trips. Define cardinality and source/target fields.",
        "**Caching:** enable `runtime.cache` with a TTL for hot read-only endpoints. It is not a substitute for authorization."
      ]},
      { label: "dab-config.json", code: R`{
  "$schema": "https://github.com/Azure/data-api-builder/releases/latest/download/dab.draft.schema.json",
  "data-source": {
    "database-type": "mssql",
    "connection-string": "@env('SQL_CONNECTION_STRING')"
  },
  "runtime": {
    "rest": { "enabled": true, "path": "/api" },
    "graphql": {
      "enabled": true,
      "path": "/graphql",
      "allow-introspection": false,
      "depth-limit": 8
    },
    "cache": { "enabled": true, "ttl-seconds": 5 }
  },
  "entities": {
    "Product": {
      "source": { "object": "dbo.Products", "type": "table" },
      "permissions": [
        { "role": "anonymous", "actions": ["read"] },
        { "role": "inventory-manager", "actions": ["create", "read", "update"] }
      ],
      "relationships": {
        "category": {
          "cardinality": "one",
          "target.entity": "Category",
          "source.fields": ["CategoryID"],
          "target.fields": ["CategoryID"]
        }
      }
    }
  }
}`},
      { h: "Deploying DAB", ul: [
        "DAB ships as a container image `mcr.microsoft.com/azure-databases/data-api-builder`. Add your config and expose port 5000 (default).",
        "**Azure Container Apps** is the usual recommendation: serverless containers, scale to zero when idle, scale out on traffic, managed identity support, and simple environment-based configuration.",
        "Other options: App Service, Azure Kubernetes Service, Azure Container Instances, or on-premises/IIS. Choose based on scaling, networking and operational needs.",
        "Store the connection string as an environment variable or secret — not in `dab-config.json`. Keep the config in source control (without secrets) and deploy it with the image."
      ]},
      { h: "Monitoring: Azure Monitor, Application Insights, Log Analytics", ul: [
        "Set the `APPLICATIONINSIGHTS_CONNECTION_STRING` environment variable and DAB emits telemetry automatically. **Application Insights** captures request traces (REST/GraphQL timing, status code, response size), dependency calls to SQL Server (duration, success), exceptions and custom events.",
        "**Log Analytics workspace** is the central store you query with Kusto (KQL) across Azure resources. Use it to correlate DAB requests with database metrics and to build alerts.",
        "**Azure Monitor** brings metrics, logs and alerts together: alert on failed requests, p95 latency, DTU/vCore CPU, IO, storage, blocked requests or deadlocks. Use resource logs for SQL auditing/diagnostics where configured.",
        "Build dashboards that answer operator questions: Is latency up? Which dependency is slow? Are errors rising? Is a limit being hit?"
      ]},
      { h: "Handling changes: pick the mechanism by need", table: {
        head: ["Mechanism", "What it records", "How consumers get it", "Best for"],
        rows: [
          ["Change Tracking (CT)", "Which rows changed and the operation; no before/after values. Synchronous, low overhead, needs a primary key.", "Query `CHANGETABLE(CHANGES ...)` with the last sync version", "Data synchronization and ETL saying “what changed since I last looked?”"],
          ["Change Data Capture (CDC)", "Full insert/update/delete rows including before/after column values in change tables", "Query change functions (`cdc.*`) or read change tables; capture runs asynchronously", "Auditing, replication, streaming changes into analytics"],
          ["Change Event Streaming (CES, preview)", "Row changes pushed as CloudEvents (JSON or Avro) without polling", "Event Hubs or Fabric Eventstream", "Near-real-time, high-throughput fan-out to event consumers"],
          ["Azure Functions SQL trigger", "A function fires for inserted/updated/deleted rows; it polls Change Tracking under the hood", "Azure Functions binding; defaults: batch of 100, 1,000 ms polling, 1,000 pending changes per worker", "Serverless code reacting to changes — no polling loop to write"],
          ["Azure Logic Apps", "SQL connector triggers such as “when an item is created/modified” (polling)", "Low-code workflow actions", "Simple integration and workflow automation"],
          ["DML trigger", "In-database immediate reaction to DML", "Runs inside the transaction", "Local audit/derived changes — avoid slow or external calls in triggers"]
        ]
      }},
      { label: "Change Tracking: enable and query net changes", code: R`ALTER DATABASE Sales
  SET CHANGE_TRACKING = ON (CHANGE_RETENTION = 2 DAYS, AUTO_CLEANUP = ON);

ALTER TABLE dbo.Orders ENABLE CHANGE_TRACKING WITH (TRACK_COLUMNS_UPDATED = ON);

-- Rows changed since version 0 (use the version saved by your ETL job)
SELECT o.OrderID, o.TotalAmount, ct.SYS_CHANGE_OPERATION, ct.SYS_CHANGE_VERSION
FROM dbo.Orders AS o
RIGHT OUTER JOIN CHANGETABLE(CHANGES dbo.Orders, 0) AS ct
  ON ct.OrderID = o.OrderID;`},
      { note: { tone: "trap", title: "Change Tracking has no history", text: "It tells you a row changed and what the net change is, not what the values were before. If you need before/after values or an audit trail, use CDC or triggers written for auditing. And Azure Functions with the SQL trigger needs permissions beyond db_datareader/db_datawriter (it creates objects in the `az_func` schema and views change tracking)." } }
    ],
    traps: [
      { t: "DAB exposes everything in the database", d: "Only configured entities exist, and each needs explicit role permissions." },
      { t: "Change Tracking stores old values", d: "It stores the fact a row changed; CDC stores the changed data." },
      { t: "CDC and Change Tracking work for every table", d: "CT requires a primary key. CDC change tables grow with retention; plan cleanup and storage." },
      { t: "Functions SQL trigger is push-based", d: "It uses a polling loop over Change Tracking under the hood; tune concurrency and batch settings for load." },
      { t: "Application Insights is only for the app", d: "With the connection string set, DAB emits request and database dependency telemetry into it." }
    ],
    checklist: ["Write a DAB config with data-source, runtime, entities, permissions and relationships", "Explain exposing views and stored procedures through DAB", "Choose a DAB deployment target", "Describe Application Insights, Azure Monitor and Log Analytics roles", "Choose CT, CDC, CES, Functions trigger, Logic Apps or DML triggers for a scenario"]
  });
})();
