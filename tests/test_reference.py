import sqlite3
import unittest
from pathlib import Path

class ReferenceTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.db.executescript(Path(__file__).with_name('reference.sql').read_text())
    def tearDown(self):
        self.db.close()
    def enqueue(self, occurrence='slot-1'):
        return self.db.execute("INSERT INTO runs(job_key,occurrence,status,eligible_ms) VALUES ('example',?,'queued',0) ON CONFLICT DO NOTHING", (occurrence,)).rowcount
    def claim(self, occurrence='slot-1', now=0):
        return self.db.execute("""UPDATE runs SET status='running',generation=generation+1,attempts=attempts+1,lease_until_ms=?
          WHERE job_key='example' AND occurrence=? AND status IN ('queued','retry') AND eligible_ms<=?
          AND NOT EXISTS (SELECT 1 FROM runs WHERE job_key='example' AND status='running')""", (now+100,occurrence,now)).rowcount
    def finish(self, generation, now=1):
        return self.db.execute("""UPDATE runs SET status='succeeded',lease_until_ms=NULL WHERE job_key='example' AND occurrence='slot-1'
          AND status='running' AND generation=? AND lease_until_ms>?""", (generation,now)).rowcount
    def test_duplicate_enqueue_and_claim(self):
        self.assertEqual(self.enqueue(),1)
        self.assertEqual(self.enqueue(),0)
        self.assertEqual(self.claim(),1)
        self.assertEqual(self.claim(),0)
    def test_no_overlap_across_occurrences(self):
        self.enqueue(); self.enqueue('slot-2')
        self.assertEqual(self.claim(),1)
        self.assertEqual(self.claim('slot-2'),0)
        self.assertEqual(self.finish(1),1)
        self.assertEqual(self.claim('slot-2'),1)
    def test_fenced_reclaim(self):
        self.enqueue(); self.claim()
        self.assertEqual(self.finish(1,100),0)
        self.db.execute("UPDATE runs SET status='retry',lease_until_ms=NULL,eligible_ms=100 WHERE status='running' AND lease_until_ms<=100")
        self.assertEqual(self.claim(now=100),1)
        self.assertEqual(self.finish(1,101),0)
        self.assertEqual(self.finish(2,101),1)
    def test_retry_not_before_due(self):
        self.enqueue(); self.claim()
        self.db.execute("UPDATE runs SET status='retry',lease_until_ms=NULL,eligible_ms=200 WHERE status='running'")
        self.assertEqual(self.claim(now=199),0)
        self.assertEqual(self.claim(now=200),1)
    def test_uncertain_not_reclaimed(self):
        self.enqueue(); self.claim()
        self.db.execute("UPDATE runs SET status='uncertain',lease_until_ms=NULL WHERE status='running'")
        self.assertEqual(self.claim(now=1000),0)

if __name__ == '__main__':
    unittest.main()
