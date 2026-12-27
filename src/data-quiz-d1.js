/* Questions: Domain 1 — Design and develop database solutions (19) */
(function () {
  const Q = window.DP.questions;

  Q.push(
    {
      id: "d1q01", domain: 1, topic: "Data types", difficulty: "easy", type: "mc",
      prompt: "A finance table stores order totals in multiple currencies. Calculations must be exact to the cent. Which data type should the TotalAmount column use?",
      options: ["float", "decimal(12,2)", "real", "money"],
      answer: 1,
      explain: "`decimal(p,s)` is an exact numeric type: p is total digits, s is digits after the decimal point. `float` and `real` are approximate binary floating point and can lose cents. `money` is exact-ish but has only four decimal places, is proprietary and is generally discouraged for new design; `decimal(12,2)` is the standard exam answer."
    },
    {
      id: "d1q02", domain: 1, topic: "Constraints", difficulty: "easy", type: "mc",
      prompt: "You need to guarantee that no order’s TotalAmount is negative. Which constraint should you add to the Orders table?",
      options: ["A CHECK constraint on TotalAmount", "A FOREIGN KEY constraint to a lookup table of valid amounts", "A DEFAULT constraint of 0 on TotalAmount", "A filtered UNIQUE index on TotalAmount"],
      answer: 0,
      explain: "`CHECK (TotalAmount >= 0)` validates the current row whenever it is inserted or updated. A DEFAULT only fills an omitted value — a negative value inserted explicitly would still be stored. A CHECK cannot query other tables or rows, but a simple range rule on the same row is exactly what it is for."
    },
    {
      id: "d1q03", domain: 1, topic: "Columnstore", difficulty: "easy", type: "mc",
      prompt: "A reporting table will hold billions of sales rows and is queried with large aggregations over date ranges. It is loaded nightly in batches and rarely updated one row at a time. Which index design fits best?",
      options: ["Clustered columnstore index", "Heap with a single nonclustered index on OrderDate", "Clustered rowstore index on OrderID with a filtered index", "XML index on an order-details column"],
      answer: 0,
      explain: "Columnstore indexes store data by column in compressed segments and use batch-mode execution, which is ideal for scanning and aggregating millions of rows. Rowstore B-trees are better for point lookups and short OLTP transactions. “Frequent single-row updates” would argue against columnstore — that is not this workload."
    },
    {
      id: "d1q04", domain: 1, topic: "Specialized tables", difficulty: "medium", type: "mc",
      prompt: "A regulator requires proof that financial ledger rows have never been modified or deleted, even by a database administrator, and that the database can produce cryptographic digests to verify it. Which SQL Server table feature is designed for this?",
      options: ["System-versioned temporal table", "Ledger table", "In-memory memory-optimized table", "Graph edge table"],
      answer: 1,
      explain: "Ledger tables are tamper-evident and append-only: updates and deletes are captured in ledger history tables, database digests are stored, and verification views/functions detect tampering. Temporal tables automatically keep row history for point-in-time queries, but they are for auditing row versions over time, not for proving to an external auditor that nothing was altered. Ledger is the compliance/tamper-evidence answer."
    },
    {
      id: "d1q05", domain: 1, topic: "Row filtering with window functions", difficulty: "medium", type: "mc",
      prompt: "You need the single most recent order for each customer from Sales.Orders. Ties on OrderDate must be broken by the highest OrderID, and exactly one row per customer must be returned. The query reads from a CTE named Ranked that computes the window function. Which filter in the outer query is correct?",
      options: ["WHERE ROW_NUMBER() OVER (PARTITION BY CustomerID ORDER BY OrderDate DESC, OrderID DESC) = 1", "WHERE rn = 1, with ROW_NUMBER() OVER (PARTITION BY CustomerID ORDER BY OrderDate DESC, OrderID DESC) AS rn", "WHERE DENSE_RANK() OVER (PARTITION BY CustomerID ORDER BY OrderDate DESC) = 1", "WHERE OrderDate = MAX(OrderDate) GROUP BY CustomerID"],
      answer: 1,
      explain: "`ROW_NUMBER()` gives every row a unique sequence inside the partition, so with a deterministic ORDER BY (`OrderDate DESC, OrderID DESC`) exactly one row gets `rn = 1` per customer. You cannot place a window function in WHERE; it is computed in the CTE and filtered outside. `RANK()` or `DENSE_RANK()` could return multiple rows on ties."
    },
    {
      id: "d1q06", domain: 1, topic: "Logical query order", difficulty: "medium", type: "order",
      prompt: "Place the clauses in the order SQL Server logically processes them when evaluating a SELECT query containing window functions.",
      order: ["FROM / JOIN", "WHERE", "GROUP BY", "HAVING", "SELECT (window functions)", "ORDER BY"],
      explain: "Logical processing order: FROM (and JOIN) builds the row source → WHERE filters rows → GROUP BY groups them → HAVING filters groups → SELECT computes expressions and window functions → ORDER BY sorts the final result. Because WHERE runs before the SELECT list, you cannot filter on a window function there; compute it in a CTE and filter in the outer query."
    },
    {
      id: "d1q07", domain: 1, topic: "JSON functions", difficulty: "medium", type: "mc",
      prompt: "A row’s Metadata column is JSON: {\"tags\":[\"sale\",\"new\"],\"color\":\"red\"}. You want the tags array returned intact as JSON so the application can parse it. Which expression should you use?",
      options: ["JSON_VALUE(Metadata, '$.tags')", "JSON_QUERY(Metadata, '$.tags')", "OPENJSON(Metadata, '$.tags')", "JSON_MODIFY(Metadata, '$.tags')"],
      answer: 1,
      explain: "`JSON_QUERY` returns a JSON fragment (object or array) as text. `JSON_VALUE` returns a scalar, so for an array it returns NULL. `OPENJSON` is for shredding JSON into a rowset, not for returning the array as a value. `JSON_MODIFY` updates a property."
    },
    {
      id: "d1q08", domain: 1, topic: "Ranking functions", difficulty: "medium", type: "mc",
      prompt: "Scores in a partition are 100, 100, 90. Which ranking function returns 1, 1, 3 when ordered by score descending?",
      options: ["DENSE_RANK()", "ROW_NUMBER()", "RANK()", "NTILE(3)"],
      answer: 2,
      explain: "`RANK()` gives tied values the same rank and leaves a gap afterwards: 1, 1, 3. `DENSE_RANK()` has no gaps: 1, 1, 2. `ROW_NUMBER()` never ties: 1, 2, 3. `NTILE(3)` splits the rows into bucket numbers, not score ranks."
    },
    {
      id: "d1q09", domain: 1, topic: "Views", difficulty: "medium", type: "mc",
      prompt: "A view selects rows WHERE OrderStatus <> 'Cancelled' AND TotalAmount >= 100. You want inserts and updates through the view to fail if the resulting row would not satisfy those predicates — so rows cannot vanish from the view after being written. What should you add to the view?",
      options: ["SCHEMABINDING", "WITH CHECK OPTION", "WITH ENCRYPTION", "A CHECK constraint on the underlying table"],
      answer: 1,
      explain: "`WITH CHECK OPTION` rejects any INSERT or UPDATE through the view that would make the row invisible to the view’s own WHERE clause. `SCHEMABINDING` prevents underlying objects from being altered in ways that break the view — it does not enforce the view’s filter on writes. A table CHECK constraint validates the table’s rules, not the view’s predicate."
    },
    {
      id: "d1q10", domain: 1, topic: "Triggers", difficulty: "medium", type: "mc",
      prompt: "An AFTER UPDATE trigger on dbo.Products logs price changes to an audit table. A single UPDATE statement can change thousands of rows. How should the trigger capture the old and new prices?",
      options: ["Store the new price in a scalar variable from inserted and compare it with deleted", "Loop over each row in inserted and update the audit table once per row", "Join the inserted and deleted pseudo-tables set-based and insert all changed rows in one statement", "Use OUTPUT INTO on the UPDATE statement and skip the trigger"],
      answer: 2,
      explain: "Triggers fire once per statement, and `inserted`/`deleted` contain one row per affected row. Assigning to variables keeps only an arbitrary single row, and row-by-row loops are slow. Join the pseudo-tables on the primary key (`deleted.UnitPrice <> inserted.UnitPrice`) and insert all changes in one set-based statement."
    },
    {
      id: "d1q11", domain: 1, topic: "Functions", difficulty: "medium", type: "mc",
      prompt: "You need a reusable, parameterized query that returns a table for use with CROSS APPLY in several larger queries. Performance matters because it runs per outer row. Which object should you create?",
      options: ["A scalar user-defined function that returns one computed value", "A multi-statement table-valued function with a table variable", "An inline table-valued function containing a single SELECT", "A stored procedure that returns a result set"],
      answer: 2,
      explain: "An inline table-valued function is a single `RETURNS TABLE AS RETURN (SELECT ...)`; the optimizer can expand it into the outer query and use statistics, so it performs well with `CROSS APPLY`. Multi-statement TVFs use a table variable with no statistics and can be slow. Scalar functions do not return a table; a stored procedure cannot be called inline in a SELECT."
    },
    {
      id: "d1q12", domain: 1, topic: "OPENJSON", difficulty: "easy", type: "mc",
      prompt: "You call OPENJSON(Metadata) without a WITH clause on a JSON array. Which columns does the result contain?",
      options: ["key, value, type", "id, name, value", "path, value, type", "key, value, is_json"],
      answer: 0,
      explain: "Without `WITH`, `OPENJSON` returns three columns: `key` (the array index or object property name as nvarchar), `value` (the value as nvarchar) and `type` (an int: 0 null, 1 string, 2 number, 3 boolean, 4 array, 5 object). Using `WITH (...)` lets you name and type the columns."
    },
    {
      id: "d1q13", domain: 1, topic: "Regular expressions", difficulty: "medium", type: "mc",
      prompt: "You validate email addresses with REGEXP_LIKE(Email, '^[a-z0-9._%+-]+@contoso\\.com$', 'i'). What does the 'i' argument change?",
      options: ["It makes the match ignore case", "It returns the position of the first match", "It replaces each matched substring", "It limits the match to the first occurrence"],
      answer: 0,
      explain: "The third argument is the flags string; `'i'` makes matching case-insensitive (so `@Contoso.com` passes). Without it, regex matching is case-sensitive. Position, replacement and occurrence are jobs of `REGEXP_INSTR`, `REGEXP_REPLACE` and `REGEXP_SUBSTR`."
    },
    {
      id: "d1q14", domain: 1, topic: "Fuzzy matching", difficulty: "medium", type: "mc",
      prompt: "A data quality team wants to compare customer names typed with typos against a canonical name. Their names vary in length and they want a normalized similarity score where 100 means identical. Which function should they use?",
      options: ["EDIT_DISTANCE", "EDIT_DISTANCE_SIMILARITY", "JARO_WINKLER_DISTANCE", "SOUNDEX"],
      answer: 1,
      explain: "`EDIT_DISTANCE_SIMILARITY` returns a normalized 0–100 similarity suitable for names of different lengths (compare against a threshold such as 80). `EDIT_DISTANCE` returns the number of edits, where 0 is identical. `JARO_WINKLER_DISTANCE` returns 0–1 similarity and favours matching prefixes, which is useful for short names but not a 0–100 scale. `SOUNDEX` compares phonetic codes, not typo similarity."
    },
    {
      id: "d1q15", domain: 1, topic: "Correlated subqueries", difficulty: "medium", type: "mc",
      prompt: "A query finds customers who have never placed an order: SELECT CustomerID FROM Sales.Customers WHERE CustomerID NOT IN (SELECT CustomerID FROM Sales.Orders). The Orders table allows NULL in CustomerID. A few rows have NULL there, and the query returns no rows at all. What is the best fix?",
      options: ["Add DISTINCT inside the subquery", "Replace NOT IN with NOT EXISTS", "Change NOT IN to NOT IN with ISNULL(CustomerID, 0)", "Add ORDER BY CustomerID to the subquery"],
      answer: 1,
      explain: "If the subquery returns any NULL, `col NOT IN (...)` evaluates to UNKNOWN for every row, so nothing is returned. `NOT EXISTS` (an anti-join) is NULL-safe and usually optimizes well. Adding DISTINCT does not remove the NULL. Coalescing to a sentinel value can work only if 0 cannot be a real key — it is a workaround, not the robust fix."
    },
    {
      id: "d1q16", domain: 1, topic: "Error handling", difficulty: "medium", type: "mc",
      prompt: "In a CATCH block, which pattern rolls back a transaction safely without raising a second error that hides the original one?",
      options: ["ROLLBACK TRANSACTION unconditionally", "IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION", "COMMIT TRANSACTION", "ROLLBACK TRANSACTION followed by RAISERROR with severity 20"],
      answer: 1,
      explain: "If no transaction is open (or the error already rolled it back), an unconditional `ROLLBACK` raises error 3903 (“no corresponding BEGIN TRANSACTION”), masking the real failure. Guarding with `IF @@TRANCOUNT > 0` (or `IF XACT_STATE() <> 0`) rolls back only when there is something to roll back; then `THROW;` re-raises the original error."
    },
    {
      id: "d1q17", domain: 1, topic: "AI-assisted development", difficulty: "easy", type: "mc",
      prompt: "A team is connecting GitHub Copilot in agent mode to a SQL Server MCP server so the assistant can inspect schema and help write queries. Which configuration follows least-privilege guidance?",
      options: ["Connect as db_owner so Copilot can create any object it suggests", "Use a dedicated identity granted only the schema and read permissions the assistant needs", "Put the application’s connection string in the repository so tools share one login", "Disable authentication on the MCP server because it runs on the developer’s machine"],
      answer: 1,
      explain: "MCP tools act with the permissions of the identity they use. A dedicated, schema-scoped, ideally read-only identity limits the blast radius if the assistant is tricked or makes a mistake. db_owner is excessive; storing connection strings in the repository leaks secrets; running without authentication turns a local tool into an open data endpoint."
    },
    {
      id: "d1q18", domain: 1, topic: "Transactions & error handling", difficulty: "medium", type: "order",
      prompt: "Place the elements of a transaction-safe stored procedure in the order they execute, from setup through handling a failure.",
      order: ["SET NOCOUNT ON; SET XACT_ABORT ON;", "BEGIN TRY", "BEGIN TRANSACTION", "INSERT / UPDATE statements", "COMMIT TRANSACTION", "END TRY / BEGIN CATCH", "IF XACT_STATE() <> 0 ROLLBACK TRANSACTION", "THROW"],
      explain: "Setup comes first, then the protected block opens a transaction, runs the DML and commits. If anything fails, control jumps to CATCH, which rolls back only if a transaction is still open, then re-throws so the caller receives the original error. `SET XACT_ABORT ON` ensures runtime errors abort and doom the transaction instead of leaving it half-open."
    },
    {
      id: "d1q19", domain: 1, topic: "Copilot instruction files", difficulty: "medium", type: "mc",
      prompt: "A team wants Copilot suggestions in VS Code to follow their SQL conventions: schema-qualified names, no SELECT *, and parameterized dynamic SQL. They already have a repository instruction file. Which statement is most accurate?",
      options: ["The instruction file enforces the conventions at runtime, so permission mistakes are prevented", "The instruction file makes Copilot more consistent, but permissions, code review and tests still enforce the rules", "Instruction files only apply to Python and have no effect on T-SQL", "Adding the conventions to a prompt replaces the need for a repo-level instruction file"],
      answer: 1,
      explain: "Repository instruction files such as `.github/copilot-instructions.md` (and path-specific `.instructions.md` files) guide generated code toward team conventions, which improves consistency. They are not an enforcement mechanism: database permissions, RLS/DDM, parameterized queries and code review are what actually protect the system."
    }
  );
})();
