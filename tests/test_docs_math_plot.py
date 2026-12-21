import json
import unittest

from helpers import node_available, read_doc, run_node


class TestDocsMathPlot(unittest.TestCase):
    def test_math_plot_exists(self):
        src = read_doc("js/math_plot.js")
        self.assertIn("MathPlot", src)
        self.assertIn("function plot(", src)
        self.assertIn("ticksFor", src)
        self.assertIn("grid", src)

    def test_math_plot_included_in_index(self):
        html = read_doc("index.html")
        self.assertIn('src="js/math_plot.js"', html)
        self.assertLess(html.index("js/math_eval.js"), html.index("js/math_plot.js"))
        self.assertLess(html.index("js/math_plot.js"), html.index("js/math.js"))

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_ticks_and_zero(self):
        out = run_node(
            "require('./docs/js/math_plot.js');"
            "const t = globalThis.MathPlot.ticksFor(-2, 2, 4);"
            "console.log(JSON.stringify(t));"
        )
        ticks = json.loads(out)
        self.assertIn(0, ticks)
        self.assertEqual(ticks, sorted(ticks))

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_svg_plot_with_multiple_curves(self):
        out = run_node(
            "require('./docs/js/math_eval.js');"
            "require('./docs/js/math_plot.js');"
            "const svg = globalThis.MathPlot.plot(["
            "{expr:'x^2', label:'carre', color:'#ff0000'},"
            "{fn:(x)=>x, label:'droite'}"
            "], {xMin:-2, xMax:2, title:'test'});"
            "console.log(JSON.stringify({len:svg.length, curves:(svg.match(/class=\"curve\"/g)||[]).length,"
            "hasAxes:svg.includes('class=\"axis\"'), hasGrid:svg.includes('class=\"grid\"'),"
            "viewBox:svg.includes('viewBox=\"0 0 640 380\"'), red:svg.includes('#ff0000'), label:svg.includes('carre'), zero:svg.includes('>0<')}));"
        )
        data = json.loads(out)
        self.assertGreater(data["len"], 500)
        self.assertEqual(data["curves"], 2)
        self.assertTrue(data["hasAxes"])
        self.assertTrue(data["hasGrid"])
        self.assertTrue(data["viewBox"])
        self.assertTrue(data["red"])
        self.assertTrue(data["label"])
        self.assertTrue(data["zero"])


if __name__ == "__main__":
    unittest.main()
