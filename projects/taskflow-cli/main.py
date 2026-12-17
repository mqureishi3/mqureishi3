"""TaskFlow CLI: persistent task management backed by SQLite."""
from __future__ import annotations

import sqlite3
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Task:
    id: int
    title: str
    description: str
    completed: bool


class TaskRepository:
    def __init__(self, database: str | Path = "taskflow.db") -> None:
        self.database = str(database)
        with self._connect() as db:
            db.execute("""
                CREATE TABLE IF NOT EXISTS tasks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL CHECK(length(trim(title)) > 0),
                    description TEXT NOT NULL DEFAULT '',
                    completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0, 1)),
                    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
            """)

    def _connect(self) -> sqlite3.Connection:
        db = sqlite3.connect(self.database)
        db.row_factory = sqlite3.Row
        return db

    @staticmethod
    def _task(row: sqlite3.Row) -> Task:
        return Task(row["id"], row["title"], row["description"], bool(row["completed"]))

    def add(self, title: str, description: str = "") -> int:
        title = title.strip()
        if not title:
            raise ValueError("Title cannot be empty.")
        with self._connect() as db:
            cursor = db.execute(
                "INSERT INTO tasks (title, description) VALUES (?, ?)",
                (title, description.strip()),
            )
            return int(cursor.lastrowid)

    def list_all(self, status: str = "all") -> list[Task]:
        filters = {"all": None, "pending": 0, "completed": 1}
        if status not in filters:
            raise ValueError("Status must be all, pending, or completed.")
        query = "SELECT id, title, description, completed FROM tasks"
        params: tuple[int, ...] = ()
        if filters[status] is not None:
            query += " WHERE completed = ?"
            params = (filters[status],)
        query += " ORDER BY id DESC"
        with self._connect() as db:
            return [self._task(row) for row in db.execute(query, params).fetchall()]

    def complete(self, task_id: int) -> bool:
        with self._connect() as db:
            result = db.execute("UPDATE tasks SET completed = 1 WHERE id = ?", (task_id,))
            return result.rowcount == 1

    def delete(self, task_id: int) -> bool:
        with self._connect() as db:
            result = db.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
            return result.rowcount == 1


def display(tasks: list[Task]) -> None:
    if not tasks:
        print("No tasks found.")
        return
    for task in tasks:
        print(f"[{'x' if task.completed else ' '}] #{task.id} {task.title}")
        if task.description:
            print(f"    {task.description}")


def run(repository: TaskRepository) -> None:
    while True:
        print("\nTaskFlow\n1 Add  2 All  3 Pending  4 Completed")
        print("5 Complete  6 Delete  7 Exit")
        choice = input("Choose: ").strip()
        try:
            if choice == "1":
                task_id = repository.add(input("Title: "), input("Description: "))
                print(f"Created task #{task_id}.")
            elif choice in {"2", "3", "4"}:
                display(repository.list_all({"2": "all", "3": "pending", "4": "completed"}[choice]))
            elif choice in {"5", "6"}:
                task_id = int(input("Task ID: "))
                changed = repository.complete(task_id) if choice == "5" else repository.delete(task_id)
                print("Updated." if changed else "No task found with that ID.")
            elif choice == "7":
                print("Goodbye.")
                return
            else:
                print("Choose an option from 1 to 7.")
        except ValueError as exc:
            print(f"Invalid input: {exc}")
        except sqlite3.Error as exc:
            print(f"Database error: {exc}")


if __name__ == "__main__":
    run(TaskRepository())
