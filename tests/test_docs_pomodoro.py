import json
import unittest

from helpers import node_available, read_doc, run_node


class TestDocsPomodoro(unittest.TestCase):
    def test_pomodoro_js_exists(self):
        src = read_doc("js/pomodoro.js")
        for token in ["PomodoroEngine", "LOG_KEY", "PRESETS", "formatTime", "computeStreak",
                      "logSession", "AudioContext", "createOscillator", "study-pomodoro", "pomo-start"]:
            self.assertIn(token, src)

    def test_pomodoro_wired_in_index(self):
        html = read_doc("index.html")
        self.assertIn('id="panel-study"', html)
        self.assertIn('src="js/pomodoro.js"', html)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_presets_and_format(self):
        out = run_node(
            "require('./docs/js/pomodoro.js');"
            "const P = globalThis.PomodoroEngine;"
            "console.log(JSON.stringify({presets:P.PRESETS, t0:P.formatTime(0), t1:P.formatTime(65),"
            "t2:P.formatTime(1500), t3:P.formatTime(-5), key:P.LOG_KEY}));"
        )
        data = json.loads(out)
        self.assertEqual([(p["focus"], p["rest"]) for p in data["presets"]], [(25, 5), (50, 10)])
        self.assertEqual(data["t0"], "00:00")
        self.assertEqual(data["t1"], "01:05")
        self.assertEqual(data["t2"], "25:00")
        self.assertEqual(data["t3"], "00:00")
        self.assertEqual(data["key"], "bacforge_pomodoro_log")

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_streak_and_log(self):
        out = run_node(
            "require('./docs/js/pomodoro.js');"
            "const P = globalThis.PomodoroEngine;"
            "const now = new Date(2026, 0, 15, 10).getTime();"
            "const day = 24*60*60*1000;"
            "const log = ["
            "{ts: now - 2*day, subject:'math', minutes:25},"
            "{ts: now - day, subject:'physics', minutes:50},"
            "{ts: now, subject:'chem', minutes:25}];"
            "const gap = [log[0], log[2]];"
            "const next = P.logSession(log, {ts: now, subject:'math', minutes:50});"
            "console.log(JSON.stringify({"
            "streak:P.computeStreak(log, now), gapStreak:P.computeStreak(gap, now),"
            "yesterdayOnly:P.computeStreak([log[1]], now), empty:P.computeStreak([], now),"
            "sum:P.summarize(log), len:log.length, nextLen:next.length, last:next[next.length-1]}));"
        )
        data = json.loads(out)
        self.assertEqual(data["streak"], 3)
        self.assertEqual(data["gapStreak"], 1)
        self.assertEqual(data["yesterdayOnly"], 1)
        self.assertEqual(data["empty"], 0)
        self.assertEqual(data["sum"], {"count": 3, "totalMinutes": 100})
        self.assertEqual(data["len"], 3)
        self.assertEqual(data["nextLen"], 4)
        self.assertEqual(data["last"]["minutes"], 50)


if __name__ == "__main__":
    unittest.main()
