import tempfile
import unittest
from pathlib import Path

from main import TaskRepository


class TaskRepositoryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.repo = TaskRepository(Path(self.temp.name) / "test.sqlite")

    def tearDown(self):
        self.temp.cleanup()

    def test_add_and_retrieve(self):
        task_id = self.repo.add("  Study SQL  ", "Practise joins")
        tasks = self.repo.list_all()
        self.assertEqual(len(tasks), 1)
        self.assertEqual(tasks[0].id, task_id)
        self.assertEqual(tasks[0].title, "Study SQL")
        self.assertFalse(tasks[0].completed)

    def test_empty_title_rejected(self):
        with self.assertRaises(ValueError):
            self.repo.add("  ")

    def test_complete_and_filter(self):
        task_id = self.repo.add("Finish lab")
        self.assertTrue(self.repo.complete(task_id))
        self.assertEqual(len(self.repo.list_all("completed")), 1)
        self.assertEqual(self.repo.list_all("pending"), [])

    def test_delete(self):
        task_id = self.repo.add("Temporary")
        self.assertTrue(self.repo.delete(task_id))
        self.assertFalse(self.repo.delete(task_id))

    def test_bad_filter(self):
        with self.assertRaises(ValueError):
            self.repo.list_all("archived")


if __name__ == "__main__":
    unittest.main()
