/* Lessons: Domain 1 — Design and develop database solutions */
(function () {
  const L = window.DP.lessons;
  const R = String.raw;

  L.push({
    id: "l01", domain: 1, title: "Tables, data types & constraints", minutes: 35,
    module: "objects", tags: ["tables", "data types", "constraints", "identity", "sequence"],
    hook: "Every table is a contract. Pick the smallest type that fits, then let constraints enforce the rules the application should never be trusted to remember.",
    body: [
      { h: "Choose the data type before you write the column", p: "Storage, precision and index-ability all start with the type. The exam likes scenario wording such as “must store exact currency” or “must support Unicode names”.", ul: [
        "Exact numbers: `int`, `bigint`, `decimal(p,s)` for money. Avoid `float`/`real` for currency because binary floating point rounds.",
        "Character: `varchar` (non-Unicode) vs `nvarchar` (Unicode, one of 10 languages on the exam!). Size it — `nvarchar(100)` beats `nvarchar(max)` for indexing and estimates.",
        "Date and time: `date`, `time`, `datetime2`, `datetimeoffset` (keeps the offset). `datetime` is legacy and less precise.",
        "Special purpose: `bit` for flags, `uniqueidentifier` for GUIDs, `rowversion` for optimistic concurrency, `vector(n)` for embeddings (AI domain)."
      ]},
      { h: "Constraints are the database’s integrity rules", p: "Define them in `CREATE TABLE` or add them with `ALTER TABLE`; named constraints are easier to find and drop later.", table: {
        head: ["Constraint", "What it enforces", "Exam-worthy detail"],
        rows: [
          ["`PRIMARY KEY`", "Unique row identity", "Implicitly NOT NULL, one per table; creates a unique index (clustered by default)."],
          ["`UNIQUE`", "No duplicate values", "Allows one NULL unless the column is NOT NULL; can be filtered to enforce conditional uniqueness."],
          ["`FOREIGN KEY`", "Child values must exist in the parent", "Prevents orphan rows; options include ON DELETE CASCADE, SET NULL, NO ACTION. It does not automatically make joins fast — index the FK column."],
          ["`CHECK`", "Row-level predicate", "`CHECK (TotalAmount >= 0)`; cannot query other tables or rows."],
          ["`DEFAULT`", "Value when the column is omitted", "Does not fire when you explicitly insert NULL; a DEFAULT can call a sequence."]
        ]
      }},
      { label: "A table with named constraints", code: R`CREATE TABLE dbo.Orders (
  OrderID     bigint IDENTITY(1,1) NOT NULL
              CONSTRAINT PK_Orders PRIMARY KEY CLUSTERED,
  CustomerID  int NOT NULL
              CONSTRAINT FK_Orders_Customers REFERENCES dbo.Customers(CustomerID),
  OrderStatus nvarchar(20) NOT NULL
              CONSTRAINT DF_Orders_Status DEFAULT ('Pending'),
  TotalAmount decimal(12,2) NOT NULL
              CONSTRAINT CK_Orders_Total CHECK (TotalAmount >= 0),
  OrderDate   datetime2(0) NOT NULL
              CONSTRAINT DF_Orders_Date DEFAULT (SYSUTCDATETIME()),
  OrderNumber char(10) NOT NULL
              CONSTRAINT UQ_Orders_Number UNIQUE
);`},
      { h: "IDENTITY vs SEQUENCE", p: "Both generate numbers, but they differ in scope and lifecycle.", cols: [
        { h: "IDENTITY", p: "Property of one column. Values are never reused; gaps appear after rollbacks or reseeds. Good for a single table’s surrogate key.", tone: "cobalt" },
        { h: "SEQUENCE", p: "A database object shared by several tables or exposed in code via `NEXT VALUE FOR`. Can be cached, restarted, or cycled. Good for order numbers or cross-table numbering.", tone: "good" }
      ]},
      { note: { tone: "tip", title: "Design habit", text: "Keep predictable data in typed columns. The flexible, category-specific extras belong in a JSON column (next lessons)." } }
    ],
    traps: [
      { t: "float for money", d: "`float` is approximate. Use `decimal(p,s)` when cents must add up." },
      { t: "Expecting DEFAULT to replace NULL", d: "`INSERT ... VALUES (NULL)` stores NULL. DEFAULT only applies when the column is omitted." },
      { t: "UNIQUE means NOT NULL", d: "It does not. Add NOT NULL, or use a filtered unique index to allow many inactive rows." },
      { t: "CHECK across tables", d: "A CHECK constraint sees only the current row. Cross-row rules need a trigger or application logic." }
    ],
    checklist: ["Pick a data type using precision, size and Unicode needs", "Create PRIMARY KEY, FOREIGN KEY, UNIQUE, CHECK and DEFAULT constraints", "Explain when to use IDENTITY vs SEQUENCE"]
  });

  L.push({
    id: "l02", domain: 1, title: "Indexes & specialized table types", minutes: 45,
    module: "objects", tags: ["indexes", "columnstore", "temporal", "ledger", "graph", "memory-optimized", "external table"],
    hook: "Rowstore finds rows; columnstore scans facts. Specialized tables add history, tamper evidence, relationships and memory speed when a plain table is not enough.",
    body: [
      { h: "Rowstore indexes: clustered vs nonclustered", ul: [
        "A **clustered** index defines the physical order of the table (one per table; the leaf level is the data). A heap is a table with no clustered index.",
        "A **nonclustered** index stores the key plus a pointer/locator to the row. `INCLUDE` adds covering columns; `WHERE` makes a filtered index for a subset of rows.",
        "Key order matters: an index on `(CustomerID, OrderDate)` helps searches on CustomerID, or CustomerID + OrderDate, but not OrderDate alone.",
        "Every index speeds reads and slows writes. Drop unused indexes."
      ]},
      { label: "Covering + filtered nonclustered index", code: R`CREATE NONCLUSTERED INDEX IX_Orders_Customer_Date
  ON dbo.Orders (CustomerID, OrderDate DESC)
  INCLUDE (TotalAmount)
  WHERE OrderStatus <> 'Cancelled';`},
      { h: "Columnstore indexes: built for big scans", table: {
        head: ["", "Rowstore (B-tree)", "Columnstore"],
        rows: [
          ["Layout", "Rows on pages; clustered order or heap", "Column segments, compressed; clustered or nonclustered"],
          ["Shines at", "Point lookups, seeks, short transactions", "Large scans, joins and aggregations over fact tables; batch-mode execution"],
          ["Avoid", "Scanning millions of rows for a SUM", "Frequent single-row updates and singleton seeks"],
          ["Watch out", "Too many indexes hurt DML", "Rowgroups fill over time; the tuple mover compresses closed groups; updates are expensive"]
        ]
      }},
      { note: { tone: "exam", title: "Scenario signal", text: "“Analytics reporting over billions of sales rows” → clustered columnstore. “High-throughput OLTP with hot rows” → rowstore or memory-optimized." } },
      { h: "Specialized table types at a glance", table: {
        head: ["Type", "What it gives you", "Key syntax / behavior"],
        rows: [
          ["Temporal (system-versioned)", "Automatic row history; point-in-time queries", "`GENERATED ALWAYS AS ROW START/END`, `PERIOD FOR SYSTEM_TIME`, `SYSTEM_VERSIONING = ON (HISTORY_TABLE = ...)`; query with `FOR SYSTEM_TIME AS OF ...`"],
          ["Ledger", "Tamper-evident, append-only history", "`WITH (LEDGER = ON, APPEND_ONLY = ON)`; database digests and verification views prove nothing was altered"],
          ["Graph", "Nodes and edges as tables", "`AS NODE`, `AS EDGE`; `$node_id`, `$edge_id`, `$from_id`, `$to_id`; query adjacency with `MATCH`"],
          ["Memory-optimized", "In-memory OLTP structures", "`WITH (MEMORY_OPTIMIZED = ON, DURABILITY = SCHEMA_AND_DATA)`; hash or range index; needs enough memory"],
          ["External", "Read data where it lives (files / lakehouse)", "`CREATE EXTERNAL TABLE` over an external data source, file format and location"]
        ]
      }},
      { cols: [
        { h: "USE temporal when…", p: "Auditors ask “what did this row look like last quarter?” or you need to recover from a bad update without backups.", tone: "good" },
        { h: "USE ledger when…", p: "Regulation demands proof that records were never altered, even by a database administrator. Append-only ledger tables store only inserts.", tone: "cobalt" }
      ]},
      { note: { tone: "trap", title: "History is read-only", text: "While `SYSTEM_VERSIONING = ON`, rows in the history table cannot be changed directly. Correct the current table inside a normal transaction and let the system write the new history row." } }
    ],
    traps: [
      { t: "More indexes = faster", d: "Every index adds write cost and storage. Cover the queries you actually run." },
      { t: "Columnstore for single-row lookups", d: "It scans and compresses extremely well but is not the tool for point seeks in OLTP." },
      { t: "Temporal is just an audit table", d: "Temporal is for row versions over time. Ledger is for tamper-evidence. They solve different compliance asks." },
      { t: "Graph queries use normal joins", d: "Graph tables use `MATCH` over edges; the `$from_id` / `$to_id` system columns hold the adjacency." }
    ],
    checklist: ["Choose rowstore vs columnstore from the workload", "Write a covering, filtered index", "Match a scenario to temporal, ledger, graph, memory-optimized or external tables"]
  });

  L.push({
    id: "l03", domain: 1, title: "JSON columns, sequences & partitioning", minutes: 35,
    module: "objects", tags: ["json", "native json", "json index", "partitioning", "sequence"],
    hook: "Flexible attributes, shared number generators and big tables that behave small: three ways to scale your schema without rewriting it.",
    body: [
      { h: "JSON columns: flexible parts beside predictable ones", p: "Keep common fields in typed columns and put record-specific attributes in a JSON column. Store documents as `nvarchar(max)` on older engines or the native `json` type in SQL Server 2025 / Azure SQL Database. Both work with the JSON functions.", ul: [
        "Read a scalar with `JSON_VALUE(doc, '$.theme')`; read an object or array with `JSON_QUERY`.",
        "Validate documents with `ISJSON(doc)` or a CHECK constraint; `JSON_PATH_EXISTS` tests a path.",
        "A native `json` column cannot be an index key. Index frequently queried paths through a computed column, or use `CREATE JSON INDEX` (SQL Server 2025 / Azure SQL) with `FOR (path)` clauses.",
        "Use `JSON_MODIFY` (or the `json` type’s `.modify()` preview method) to update a property without rewriting the method call in your head — the engine handles escaping."
      ]},
      { label: "Query and index JSON properties", code: R`CREATE TABLE dbo.ConfigurationData (
  ConfigID       int PRIMARY KEY,
  ConfigSettings json NOT NULL          -- nvarchar(max) before SQL Server 2025
);

INSERT INTO dbo.ConfigurationData (ConfigID, ConfigSettings)
VALUES (1, '{"theme":"dark","language":"en","notifications":true}');

SELECT ConfigID,
       JSON_VALUE(ConfigSettings, '$.theme') AS Theme,
       JSON_VALUE(ConfigSettings, '$.notifications') AS Notifications
FROM dbo.ConfigurationData
WHERE ISJSON(ConfigSettings) = 1;

-- Index a frequently filtered property (works on json or nvarchar(max))
ALTER TABLE dbo.ConfigurationData
  ADD ThemeValue AS JSON_VALUE(ConfigSettings, '$.theme');
CREATE INDEX IX_Config_Theme ON dbo.ConfigurationData (ThemeValue);`},
      { h: "Sequences: one counter, many tables", code: R`CREATE SEQUENCE dbo.OrderNumberSeq
  AS int START WITH 100000 INCREMENT BY 1 CACHE 50;

SELECT NEXT VALUE FOR dbo.OrderNumberSeq AS NextOrderNumber;`},
      { h: "Partitioning large tables and indexes", p: "Partitioning splits one table (or index) into units by a column, using a partition function for the boundaries and a partition scheme for the destination. On Azure SQL Database the scheme maps to PRIMARY; on SQL Server you can spread partitions across filegroups.", ul: [
        "**Why:** sliding-window loads (switch a finished month in), fast partition truncation, targeted maintenance, and partition elimination when the query filters on the partitioning column.",
        "**How:** `CREATE PARTITION FUNCTION pf_OrderDate (datetime2(0)) AS RANGE RIGHT FOR VALUES ('2025-01-01','2026-01-01');` then `CREATE PARTITION SCHEME ... AS PARTITION pf_OrderDate ALL TO ([PRIMARY]);` and `CREATE TABLE ... ON ps_OrderDate(OrderDate)`.",
        "**Elimination requires the predicate.** A query without the partitioning column scans every partition. An index is aligned when it uses the same scheme; otherwise it is non-aligned.",
        "**Stay honest:** partitioning is mainly manageability and scale. Indexes still decide whether a query is fast."
      ]},
      { label: "Partition function + scheme", code: R`CREATE PARTITION FUNCTION pf_OrderDate (datetime2(0))
  AS RANGE RIGHT FOR VALUES ('2025-01-01', '2026-01-01');

CREATE PARTITION SCHEME ps_OrderDate
  AS PARTITION pf_OrderDate ALL TO ([PRIMARY]);

CREATE TABLE dbo.OrdersPartitioned
(
  OrderID   bigint IDENTITY(1,1) NOT NULL,
  OrderDate datetime2(0) NOT NULL,
  TotalAmount decimal(12,2) NOT NULL
) ON ps_OrderDate(OrderDate);`},
      { note: { tone: "trap", title: "JSON path lookups are not automatically indexed", text: "Filtering on `JSON_VALUE(doc, '$.x')` scans unless you create a computed column/index or a JSON index. And updating the partitioning column can move a row between partitions." } }
    ],
    traps: [
      { t: "JSON_VALUE returns objects or arrays", d: "It returns a scalar up to `nvarchar(4000)`. Use `JSON_QUERY` for objects and arrays." },
      { t: "Partitioning automatically speeds every query", d: "Only predicates on the partition key enable elimination; aligned indexes matter." },
      { t: "Sequences have no gaps", d: "Rollbacks and cache restarts can leave gaps. Identity columns behave the same way." },
      { t: "Schema-valid JSON", d: "Native json validates syntax, not your business schema. Enforce required paths with CHECK constraints or validation logic." }
    ],
    checklist: ["Store and query JSON, then index a frequently queried path", "Create a sequence and use NEXT VALUE FOR", "Explain partition functions, schemes and elimination"]
  });

  L.push({
    id: "l04", domain: 1, title: "Programmability objects", minutes: 40,
    module: "programmability", tags: ["views", "stored procedures", "functions", "triggers", "TVF"],
    hook: "Views shape data, procedures package transactions, functions compute, triggers react. Pick the object that matches the job rather than bending one object to do everything.",
    body: [
      { h: "The decision table the exam expects", table: {
        head: ["Object", "Use it when…", "Remember"],
        rows: [
          ["View", "You want to reuse a query, hide columns or filter rows for a user group", "Updatable in simple cases; `WITH CHECK OPTION` rejects modifications that would make the row vanish from the view; avoid `SELECT *`."],
          ["Stored procedure", "You need parameters, DML, transactions, error handling or multiple statements", "`CREATE OR ALTER PROC`; can return result sets, OUTPUT parameters and a return code."],
          ["Scalar function", "You need one reusable value in SELECT/WHERE", "Returns a single value; runs per row, so it can hurt performance on big queries."],
          ["Inline table-valued function", "You need a parameterized table", "One SELECT, returns a table; usually the best-performing TVF."],
          ["Multi-statement TVF", "You need procedural logic that returns a table", "Uses a table variable; can be slower and has no statistics; still usable with `CROSS APPLY`."],
          ["Trigger", "You must react automatically to DML (or DDL) events", "AFTER or INSTEAD OF; uses the `inserted` and `deleted` pseudo-tables; fires once per statement, not per row."]
        ]
      }},
      { label: "Views and inline TVFs", code: R`CREATE OR ALTER VIEW Sales.HighValueOrders
AS
SELECT OrderID, CustomerID, OrderDate, TotalAmount
FROM Sales.Orders
WHERE TotalAmount >= 1000
WITH CHECK OPTION;
GO

CREATE OR ALTER FUNCTION dbo.GetCustomerOrders (@CustomerID int)
RETURNS TABLE
AS
RETURN
(
    SELECT OrderID, OrderDate, TotalAmount
    FROM Sales.Orders
    WHERE CustomerID = @CustomerID
);
GO

-- Use it like a table, possibly per outer row
SELECT c.FullName, o.OrderID, o.TotalAmount
FROM Sales.Customers AS c
CROSS APPLY dbo.GetCustomerOrders(c.CustomerID) AS o;`},
      { h: "Stored procedure with a transaction and error handling", label: "Transaction-safe procedure", code: R`CREATE OR ALTER PROCEDURE dbo.usp_AddReview
  @ProductID int, @CustomerID int, @Rating tinyint, @ReviewText nvarchar(1000)
AS
BEGIN
  SET NOCOUNT ON;
  SET XACT_ABORT ON;
  BEGIN TRY
    BEGIN TRANSACTION;
      INSERT INTO dbo.Reviews (ProductID, CustomerID, Rating, ReviewText)
      VALUES (@ProductID, @CustomerID, @Rating, @ReviewText);
    COMMIT TRANSACTION;
  END TRY
  BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
  END CATCH
END;`},
      { h: "DML trigger: audit price changes", label: "AFTER UPDATE trigger", code: R`CREATE TRIGGER trg_Products_AuditPrice
ON dbo.Products
AFTER UPDATE
AS
BEGIN
  SET NOCOUNT ON;
  IF NOT UPDATE(UnitPrice) RETURN;

  INSERT INTO Audit.PriceHistory (ProductID, OldPrice, NewPrice, ChangedAt)
  SELECT d.ProductID, d.UnitPrice, i.UnitPrice, SYSUTCDATETIME()
  FROM deleted AS d
  JOIN inserted AS i ON i.ProductID = d.ProductID
  WHERE d.UnitPrice <> i.UnitPrice;
END;`},
      { note: { tone: "exam", title: "Trigger rowcount rule", text: "A trigger runs once per statement. Never assign `inserted` values to variables unless you handle multi-row updates — always join the `inserted`/`deleted` pseudo-tables." } }
    ],
    traps: [
      { t: "Avoid SELECT * in views", d: "A later column change silently alters the view’s shape. Name columns explicitly." },
      { t: "Triggers are not per row", d: "Use set-based joins on `inserted` and `deleted`. Heavy logic in a trigger slows every write." },
      { t: "WITH CHECK OPTION is automatic", d: "Without it, you can insert a row through a view that the view’s own WHERE clause would hide." },
      { t: "Scalar functions are cheap", d: "The optimizer calls them row by row unless they can be inlined. Prefer set-based expressions or inline TVFs." }
    ],
    checklist: ["Select the right object for a scenario", "Write a view with WITH CHECK OPTION and an inline TVF", "Use inserted/deleted correctly in a trigger"]
  });

  L.push({
    id: "l05", domain: 1, title: "CTEs & window functions", minutes: 40,
    module: "advanced", tags: ["cte", "recursive cte", "window functions", "ranking", "running total"],
    hook: "Name the intermediate steps, then rank, compare and accumulate rows without collapsing the result. This is the analytics core of advanced T-SQL.",
    body: [
      { h: "Common table expressions", p: "A CTE is a named query valid for the single statement that follows. It is not a temp table: it stores nothing, cannot be indexed, and is not visible to later statements. Multiple CTEs are separated by commas and can reference earlier ones.", ul: [
        "Use CTEs to replace nested derived tables and to filter on a window function (you cannot put a window function in WHERE).",
        "A **recursive CTE** has an anchor member, `UNION ALL`, and a recursive member that references the CTE once. It stops when the recursive member returns no rows — add a guard column for cycles.",
        "Default `MAXRECURSION` is 100. Use `OPTION (MAXRECURSION 0)` for unlimited recursion. Recursion is the standard way to walk an org chart or bill of materials."
      ]},
      { label: "Recursive org chart", code: R`WITH DirectReports AS
(
    SELECT EmployeeID, ManagerID, FullName, 0 AS Level
    FROM HR.Employees
    WHERE ManagerID IS NULL

    UNION ALL

    SELECT e.EmployeeID, e.ManagerID, e.FullName, d.Level + 1
    FROM HR.Employees AS e
    JOIN DirectReports AS d ON e.ManagerID = d.EmployeeID
)
SELECT EmployeeID, FullName, Level
FROM DirectReports
ORDER BY Level, FullName;`},
      { h: "Window functions keep the detail rows", p: "`OVER (PARTITION BY ... ORDER BY ...)` defines a window beside each row. Unlike GROUP BY, no rows disappear.", table: {
        head: ["Function", "What it returns"],
        rows: [
          ["`ROW_NUMBER()`", "Unique sequence 1,2,3 inside the partition (ties are arbitrary unless the ORDER BY breaks them)."],
          ["`RANK()`", "Rank with gaps: 1, 1, 3 for tied values."],
          ["`DENSE_RANK()`", "Rank without gaps: 1, 1, 2."],
          ["`LAG(col, 1, 0)` / `LEAD(...)`", "A value from a previous or following row in the window. The third argument is the default when there is no row."],
          ["`SUM(...) OVER (PARTITION BY ... ORDER BY ... ROWS UNBOUNDED PRECEDING)`", "Running total. `ROWS` counts physical rows; the default frame with ORDER BY is `RANGE`, which includes peer rows together."],
          ["`NTILE(n)` / `PERCENT_RANK()` / `CUME_DIST()`", "Bucket number, relative rank 0–1, cumulative distribution 0–1."]
        ]
      }},
      { label: "Top order per customer + running total", code: R`WITH Ranked AS
(
    SELECT
        CustomerID,
        OrderID,
        OrderDate,
        TotalAmount,
        ROW_NUMBER() OVER (PARTITION BY CustomerID
                           ORDER BY OrderDate DESC) AS rn,
        SUM(TotalAmount) OVER (PARTITION BY CustomerID
                               ORDER BY OrderDate
                               ROWS BETWEEN UNBOUNDED PRECEDING
                                    AND CURRENT ROW) AS RunningTotal
    FROM Sales.Orders
)
SELECT CustomerID, OrderID, OrderDate, TotalAmount, RunningTotal
FROM Ranked
WHERE rn = 1;`},
      { note: { tone: "trap", title: "Can’t filter a window in WHERE", text: "`WHERE ROW_NUMBER() OVER (...) = 1` is invalid. Compute the window in a CTE or subquery, then filter in the outer query." } },
      { note: { tone: "tip", title: "Ranking tie-breaker", text: "Top-N per group is usually `ROW_NUMBER()` with a deterministic ORDER BY (for example `OrderDate DESC, OrderID DESC`). Use `RANK()` when ties must both be kept." } }
    ],
    traps: [
      { t: "A CTE is a temp table", d: "No statistics, no indexes, no reuse across statements. It is just a named subquery." },
      { t: "Filtering on a window function", d: "WHERE is evaluated before SELECT/windows. Wrap it in a CTE and filter outside." },
      { t: "ROW_NUMBER vs RANK", d: "ROW_NUMBER never ties; RANK leaves gaps after ties; DENSE_RANK has no gaps." },
      { t: "Running total with RANGE peers", d: "With ORDER BY, the default RANGE frame adds tied rows together. Use `ROWS` when you need one physical row at a time." }
    ],
    checklist: ["Write a non-recursive and recursive CTE", "Use ROW_NUMBER, RANK and DENSE_RANK correctly", "Build a running total and a top-N-per-group query"]
  });

  L.push({
    id: "l06", domain: 1, title: "JSON, regex, fuzzy & graph queries", minutes: 50,
    module: "advanced", tags: ["json", "openjson", "regexp", "fuzzy", "graph", "match"],
    hook: "Semi-structured and messy data needs its own verbs: parse it, pattern-match it, approximate it and traverse it — inside T-SQL.",
    body: [
      { h: "JSON functions: extract, shred, build", table: {
        head: ["Function", "Job"],
        rows: [
          ["`JSON_VALUE(doc, '$.path')`", "Returns a scalar (string) up to 4000 characters; NULL if the path is missing."],
          ["`JSON_QUERY(doc, '$.path')`", "Returns an object or array as JSON text."],
          ["`OPENJSON(doc)`", "Shreds a JSON array into rows: `key`, `value`, `type` (0 null, 1 string, 2 number, 3 boolean, 4 array, 5 object)."],
          ["`OPENJSON(doc) WITH (...)`", "Shreds into typed columns and nested objects you define."],
          ["`JSON_OBJECT(...)`, `JSON_ARRAY(...)`, `JSON_ARRAYAGG(x)`", "Build JSON from relational values; aggregate many rows into one array."],
          ["`JSON_MODIFY`, `JSON_CONTAINS`, `JSON_PATH_EXISTS`", "Update a property; test for a value inside an array; test whether a path exists."]
        ]
      }},
      { label: "Shred JSON with OPENJSON … WITH, then build it back", code: R`SELECT o.OrderID, t.Tag
FROM dbo.Orders AS o
CROSS APPLY OPENJSON(o.Metadata, '$.tags')
  WITH (Tag nvarchar(100) '$.name') AS t;

SELECT JSON_OBJECT('orderId': OrderID, 'total': TotalAmount) AS OrderJson
FROM dbo.Orders
WHERE OrderID = 101;

SELECT CustomerID, JSON_ARRAYAGG(OrderID) AS OrderIds
FROM dbo.Orders
GROUP BY CustomerID;`},
      { h: "Regular expressions (SQL Server 2025 / Azure SQL, ECMAScript)", p: "Regex functions use ECMAScript patterns and are case-sensitive unless you pass the `i` flag. They are not `LIKE`: anchors and character classes apply.", table: {
        head: ["Function", "What it does"],
        rows: [
          ["`REGEXP_LIKE(source, pattern, flags)`", "Predicate: does the pattern match? Use flags such as `'i'`."],
          ["`REGEXP_REPLACE(source, pattern, replacement, flags)`", "Replace matches; capture groups are referenced as `$1`, `$2`."],
          ["`REGEXP_SUBSTR(source, pattern, start, occurrence, flags, capture_group)`", "Extract the matching substring or a capture group."],
          ["`REGEXP_INSTR`, `REGEXP_COUNT`", "Position of a match; number of matches."],
          ["`REGEXP_MATCHES(source, pattern, flags)`", "Table function that returns each match (match_value, match_id)."],
          ["`REGEXP_SPLIT_TO_TABLE(source, pattern, flags)`", "Split a string into rows using a regex delimiter."]
        ]
      }},
      { label: "Validate and reformat with regex", code: R`SELECT CustomerID, Email
FROM dbo.Customers
WHERE REGEXP_LIKE(Email, '^[a-z0-9._%+-]+@contoso\.(com|org)$', 'i');

SELECT REGEXP_REPLACE(Phone, '^(\d{3})-(\d{3})-(\d{4})$', '($1) $2-$3') AS PrettyPhone
FROM dbo.Customers;

SELECT value AS Part
FROM REGEXP_SPLIT_TO_TABLE('sql,vector,search', ',');`},
      { h: "Fuzzy matching: typos and name variants", table: {
        head: ["Function", "Scale", "Best for"],
        rows: [
          ["`EDIT_DISTANCE(a, b)`", "0 = identical; higher = more edits (Levenshtein)", "Short typos; “within 2 edits” filters"],
          ["`EDIT_DISTANCE_SIMILARITY(a, b)`", "0–100; 100 = identical", "Longer strings of different lengths; threshold e.g. `>= 70`"],
          ["`JARO_WINKLER_DISTANCE(a, b)`", "0–1; 1 = identical (despite the name, it returns similarity)", "Person names and short strings where a matching prefix matters"]
        ]
      }},
      { label: "Find near-matches", code: R`SELECT CustomerName,
       EDIT_DISTANCE(CustomerName, 'Katherine') AS Edits,
       EDIT_DISTANCE_SIMILARITY(CustomerName, 'Katherine') AS SimPct
FROM dbo.Customers
WHERE EDIT_DISTANCE(CustomerName, 'Katherine') <= 2;

SELECT FirstName, JARO_WINKLER_DISTANCE(FirstName, 'Jon') AS Score
FROM dbo.Customers
WHERE JARO_WINKLER_DISTANCE(FirstName, 'Jon') > 0.85
ORDER BY Score DESC;`},
      { note: { tone: "trap", title: "Fuzzy functions can’t seek", text: "They compare characters row by row, so every candidate row is evaluated. Narrow the set first with normal predicates (country, starts-with) before fuzzy scoring." } },
      { h: "Graph queries: follow the edges", p: "Graph tables declare nodes with `AS NODE` and relationships with `AS EDGE`. Each node/edge gets system ID columns (`$node_id`, `$edge_id`; edges also have `$from_id` and `$to_id`). Traverse with `MATCH` instead of recursive joins.", label: "MATCH pattern", code: R`-- Person and Friendship tables are declared AS NODE / AS EDGE
SELECT p1.Name AS Person, f.Relationship, p2.Name AS Friend
FROM Person AS p1, Friendship AS f, Person AS p2
WHERE MATCH(p1-(f)->p2)
  AND p1.Name = N'Mika';`},
      { note: { tone: "tip", title: "Which tool for which mess?", text: "Structured multi-field context → JSON. Format validation → regex. Human typos in names → fuzzy functions. Many-to-many relationships → graph `MATCH`." } }
    ],
    traps: [
      { t: "JSON_VALUE for objects", d: "It returns NULL for a JSON object or array. Use `JSON_QUERY`." },
      { t: "OPENJSON returns typed columns by default", d: "Without `WITH`, you get key/value/type. Add `WITH (...)` to shape typed columns." },
      { t: "Regex behaves like LIKE", d: "No `%` or `_` wildcards. `\\d` means a digit, anchors matter, and matching is case-sensitive unless you pass `'i'`." },
      { t: "Jaro-Winkler direction", d: "`JARO_WINKLER_DISTANCE` and `EDIT_DISTANCE_SIMILARITY` are similarity scores (higher is closer). `EDIT_DISTANCE` alone is a distance (lower is closer)." }
    ],
    checklist: ["Shred JSON with OPENJSON WITH and build JSON with JSON_OBJECT/JSON_ARRAYAGG", "Use REGEXP_LIKE, REGEXP_REPLACE and REGEXP_SPLIT_TO_TABLE", "Choose EDIT_DISTANCE, EDIT_DISTANCE_SIMILARITY or JARO_WINKLER_DISTANCE", "Write a MATCH graph query"]
  });

  L.push({
    id: "l07", domain: 1, title: "Correlated queries & error handling", minutes: 35,
    module: "advanced", tags: ["correlated subquery", "exists", "apply", "try catch", "transactions", "throw"],
    hook: "Let the outer row feed the inner query, then wrap risky work so a failure rolls back cleanly and still tells the caller what broke.",
    body: [
      { h: "Correlated subqueries and APPLY", p: "A correlated subquery references a column from the outer query, so conceptually it is evaluated for each outer row. The optimizer often turns it into a join. Know the shapes:", ul: [
        "`EXISTS (SELECT 1 FROM ... WHERE inner.key = outer.key)` → semi-join: keep outer rows with at least one match. It stops at the first match and handles NULLs safely.",
        "`NOT EXISTS (...)` → anti-join: keep outer rows with no match. Prefer it to `NOT IN` when the inner column can be NULL — `NOT IN` returns no rows if the list contains NULL.",
        "`CROSS APPLY` / `OUTER APPLY` call a table-valued expression per outer row. `CROSS` drops outer rows with no result; `OUTER` keeps them with NULLs. Perfect for “latest N per group”."
      ]},
      { label: "EXISTS vs NOT IN; latest order per customer", code: R`-- Customers with at least one large order
SELECT c.CustomerID, c.FullName
FROM Sales.Customers AS c
WHERE EXISTS (
    SELECT 1 FROM Sales.Orders AS o
    WHERE o.CustomerID = c.CustomerID
      AND o.TotalAmount > 500
);

-- Latest order for each customer (keeps customers with no orders)
SELECT c.CustomerID, o.OrderID, o.OrderDate
FROM Sales.Customers AS c
OUTER APPLY (
    SELECT TOP (1) OrderID, OrderDate
    FROM Sales.Orders
    WHERE CustomerID = c.CustomerID
    ORDER BY OrderDate DESC, OrderID DESC
) AS o;`},
      { h: "TRY…CATCH and transactions", p: "`TRY...CATCH` catches most runtime errors with severity 11–19. It does not catch compilation errors in the same scope, errors with severity 20+ that terminate the connection, or attention/timeouts.", ul: [
        "CATCH-block functions: `ERROR_NUMBER()`, `ERROR_MESSAGE()`, `ERROR_SEVERITY()`, `ERROR_STATE()`, `ERROR_LINE()`, `ERROR_PROCEDURE()` — only valid inside CATCH.",
        "`THROW;` with no parameters re-throws the original error. `THROW 50001, 'message', 1;` raises a custom error (severity 16). End the preceding statement with a semicolon.",
        "`SET XACT_ABORT ON` makes most runtime errors doom the transaction and roll it back. Combine it with `TRY...CATCH` and check `XACT_STATE()` or `@@TRANCOUNT` before rolling back.",
        "`XACT_STATE()` = 1 means a committable transaction, -1 an uncommittable one, 0 none. `@@TRANCOUNT` tells you whether any transaction is open."
      ]},
      { label: "The production pattern", code: R`SET NOCOUNT ON;
SET XACT_ABORT ON;

BEGIN TRY
    BEGIN TRANSACTION;

        UPDATE Sales.Orders
        SET OrderStatus = 'Paid'
        WHERE OrderID = 101;

        INSERT INTO Audit.OrderEvents (OrderID, EventType, LoggedAt)
        VALUES (101, 'Paid', SYSUTCDATETIME());

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0
        ROLLBACK TRANSACTION;

    -- Re-throw so the caller sees the real error
    THROW;
END CATCH;`},
      { note: { tone: "exam", title: "Why check before ROLLBACK?", text: "If no transaction is open (or an error already rolled it back), `ROLLBACK` raises “no corresponding BEGIN TRANSACTION”. Checking `XACT_STATE()` or `@@TRANCOUNT` keeps the original error intact." } },
      { note: { tone: "trap", title: "NOT IN + NULL = empty result", text: "If the subquery returns any NULL, `col NOT IN (subquery)` evaluates to UNKNOWN for every row and returns nothing. Use `NOT EXISTS`." } }
    ],
    traps: [
      { t: "TRY…CATCH catches everything", d: "Compile errors in the same scope, severity 20+ connection errors and timeouts bypass CATCH." },
      { t: "THROW needs a message", d: "`THROW;` alone re-throws the current error. A parameterized THROW always uses severity 16." },
      { t: "Calling ERROR_MESSAGE() anywhere", d: "It returns NULL outside a CATCH block. Capture what you need inside CATCH." },
      { t: "Correlated subqueries are always slow", d: "With the right indexes they are often optimized into joins. Check the plan, not the syntax." }
    ],
    checklist: ["Rewrite NOT IN as NOT EXISTS and explain why", "Use OUTER APPLY for top-N per outer row", "Apply the SET XACT_ABORT ON + TRY/CATCH + XACT_STATE + THROW pattern"]
  });

  L.push({
    id: "l08", domain: 1, title: "AI-assisted SQL development", minutes: 40,
    module: "copilot", tags: ["copilot", "instruction files", "mcp", "security"],
    hook: "Copilot drafts, MCP grounds it in your real schema, instruction files keep it consistent — and you still own security and correctness.",
    body: [
      { h: "The tools and what each one is for", table: {
        head: ["Tool", "Where it runs", "What it helps with"],
        rows: [
          ["GitHub Copilot + Copilot Chat", "VS Code, Visual Studio, SSMS (extension)", "Generate, explain and optimize T-SQL in the editor where your schema and .sqlproj live"],
          ["Copilot in Azure SQL Database", "Azure portal", "Natural-language help and performance diagnostics using database context such as catalog views and Query Store; review output before running"],
          ["Fabric Copilot", "Microsoft Fabric experiences", "Assistance across Fabric workloads (data factory, warehouses, notebooks, reports) once enabled for the tenant/capacity"],
          ["MCP servers", "Connected to the AI assistant", "Give the model real, scoped tools: inspect schema, run read-only queries, read lakehouse data"]
        ]
      }},
      { h: "Treat generated SQL as a first draft", ul: [
        "**Review before execution.** Check data types, join cardinality, NULL handling, permissions and cost. The assistant optimizes for plausible code, not your business rules.",
        "**Never paste secrets.** No connection strings, API keys or PII in prompts. Use least-privilege, dedicated identities for MCP connections.",
        "**Block injection.** Generated dynamic SQL must parameterize user input through `sp_executesql` — never string concatenation.",
        "**Check exposure.** AI might add `SELECT *`, expose a column through a view, or suggest `db_owner` for convenience. Validate against least privilege."
      ]},
      { label: "Dynamic SQL: reject concatenation, use parameters", code: R`-- DANGEROUS: user input concatenated into the statement
SET @sql = N'SELECT * FROM dbo.Customers WHERE Email = ''' + @Email + N'''';

-- SAFE: parameterized
EXEC sys.sp_executesql
    N'SELECT CustomerID, Email FROM dbo.Customers WHERE Email = @Email',
    N'@Email nvarchar(320)',
    @Email = @Email;`},
      { h: "Enable and configure Copilot, models and MCP tools", ul: [
        "VS Code: sign in with a GitHub account that has Copilot access, install GitHub Copilot and Copilot Chat, then pick the model and tools from the chat pane. Agent mode can call MCP tools when you approve them.",
        "SSMS: install the GitHub Copilot extension and sign in; summaries and suggestions appear alongside the query editor.",
        "Fabric: an admin enables Copilot tenant settings and the capacity must be in a supported region; users then choose Copilot in supported workloads.",
        "MCP servers are configured in the client (for VS Code, workspace or user `mcp.json`) and started on demand. Trust only servers you intend to use, scope their tools, and check what each tool can read or change."
      ]},
      { label: "Instruction file example (.github/copilot-instructions.md)", code: R`# SQL project instructions
- Target: Azure SQL Database, compatibility level 170.
- Use schema-qualified names. Never use SELECT *.
- Use CREATE OR ALTER for views, procedures, functions and triggers.
- Parameterize all values with sp_executesql; never concatenate user input.
- Use SET NOCOUNT ON in procedures; wrap transactions with SET XACT_ABORT ON and TRY...CATCH.
- Before adding an index, check existing indexes and the queries it must serve.`},
      { h: "Instruction files and MCP endpoints", ul: [
        "`.github/copilot-instructions.md` applies across the repository. Path-specific `.instructions.md` files (with an `applyTo` front matter pattern, e.g. `**/*.sql`) add T-SQL conventions only where needed. `AGENTS.md` is also read by agents that support it.",
        "Good instructions are short, specific and testable: target platform, naming, error handling, security rules, build/test commands, known pitfalls. Commit them so the whole team gets the same behavior.",
        "The **Model Context Protocol (MCP)** lets an assistant call external tools. A SQL Server or Fabric MCP server can expose schema discovery and query tools; Data API Builder can also expose MCP tools from a configuration.",
        "Connect MCP with the minimum scope: a dedicated Entra ID or SQL identity, only the objects the assistant needs, ideally read-only, plus network controls. Treat text returned from the database as untrusted in the assistant’s eyes — it can contain prompt-injection content."
      ]},
      { note: { tone: "exam", title: "Instruction files are guidance, not enforcement", text: "Real protection comes from permissions, RLS, DDM, parameterized queries and code review. Instructions simply make the assistant produce more consistent drafts." } }
    ],
    traps: [
      { t: "Copilot output is production-ready", d: "It is a draft. Review logic, permissions, types, NULLs and plan shape; add tests." },
      { t: "MCP needs db_owner", d: "Not at all. Start with a read-only, schema-scoped identity and only widen when a task truly needs writes." },
      { t: "Pasting a connection string helps the model", d: "Never share credentials in prompts. If a secret leaked, rotate it." },
      { t: "Instruction files enforce rules", d: "They steer generation. Only database permissions and code review enforce security." }
    ],
    checklist: ["Describe Copilot, Fabric Copilot and MCP servers", "Explain the security impact of connecting AI assistants to a database", "Write repo-level and path-specific instruction files", "Configure MCP connections with least privilege"]
  });
})();
