# Retail Database Lab

A Microsoft SQL Server practice database modelling customers, products, orders, and order items. The scripts demonstrate core relational database and T-SQL concepts.

## Concepts

- Primary and foreign keys, unique and check constraints.
- Joins, filtering, grouping, and aggregate calculations.
- Composite nonclustered indexes with included columns.
- Parameterized stored procedure with date-range filtering.
- Set-based trigger using the `inserted` and `deleted` tables.
- Transaction control with validation and error handling.

## Run

1. Use SQL Server Management Studio with SQL Server 2014 or later.
2. Create and select a disposable practice database.
3. Open `schema_and_examples.sql`, review it, and execute it.

**Warning:** The script drops and recreates tables with these names in the selected database. Never run it against production or valuable data.

## Files

- `schema_and_examples.sql` — schema, sample data, indexes, queries, procedure, trigger, and transaction example.

## Further work

Add role permissions, more procedures, execution-plan comparisons, and an API layer.
