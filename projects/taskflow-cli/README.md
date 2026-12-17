# TaskFlow CLI

A terminal-based task manager using Python and SQLite. Tasks persist in a local database across application runs.

## Features

- Create tasks with a title and optional description.
- List all, pending, or completed tasks.
- Mark a task complete and delete tasks by ID.
- Validate input and report missing records.
- Keep database operations in a repository class.
- Automated unit tests using Python's standard library.

## Requirements

Python 3.10+. No third-party dependencies.

## Run

```bash
python main.py
```

## Test

```bash
python -m unittest discover -s tests -v
```

The SQLite database is created as `taskflow.db` in the current directory.

## Design

The CLI handles user interaction; `TaskRepository` owns persistence. SQL values are passed with placeholders, not concatenated into query strings.

## Future ideas

Due dates, priorities, tags, search, CSV export, and a REST API.
