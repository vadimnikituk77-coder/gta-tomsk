import importlib.util
import unittest
from pathlib import Path

ROOT=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("road_graph",ROOT/"build_tomsk_road_graph.py")
road_graph=importlib.util.module_from_spec(spec); spec.loader.exec_module(road_graph)

class RoadGraphTests(unittest.TestCase):
    def build(self, features):
        return road_graph.build_graph({"projection":"test","bbox":[],"features":features})
    def test_oneway_forward_has_no_reverse_arc(self):
        graph=self.build([{"t":"r","osm_id":1,"c":[[0,0],[2,0]],"r":1,"tags":{"highway":"primary","oneway":"yes"}}])
        self.assertEqual(len(graph["edges"]),1)
        self.assertEqual(graph["edges"][0]["direction"],"forward")
    def test_oneway_minus_one_reverses_arc(self):
        graph=self.build([{"t":"r","osm_id":1,"c":[[0,0],[2,0]],"r":1,"tags":{"highway":"primary","oneway":"-1"}}])
        self.assertEqual(len(graph["edges"]),1)
        self.assertEqual(graph["edges"][0]["direction"],"reverse")
    def test_bridge_crossing_is_not_connected_to_ground_road(self):
        features=[
            {"t":"r","osm_id":1,"c":[[0,0],[2,0]],"r":1,"tags":{"highway":"primary"}},
            {"t":"r","osm_id":2,"c":[[1,-1],[1,1]],"r":2,"tags":{"highway":"residential","bridge":"yes","layer":"1"}},
        ]
        graph=self.build(features)
        self.assertEqual(graph["stats"]["same_level_intersections_split"],0)
        self.assertGreater(graph["stats"]["grade_separated_geometric_crossings_not_connected"],0)
    def test_same_level_crossing_is_split(self):
        features=[
            {"t":"r","osm_id":1,"c":[[0,0],[2,0]],"r":1,"tags":{"highway":"primary"}},
            {"t":"r","osm_id":2,"c":[[1,-1],[1,1]],"r":2,"tags":{"highway":"residential"}},
        ]
        graph=self.build(features)
        self.assertEqual(graph["stats"]["same_level_intersections_split"],1)
        self.assertEqual(graph["stats"]["junctions_degree_3_plus"],1)
    def test_private_road_is_marked_restricted(self):
        graph=self.build([{"t":"r","osm_id":1,"c":[[0,0],[2,0]],"r":3,"tags":{"highway":"service","access":"private"}}])
        self.assertTrue(graph["edges"][0]["access_restricted"])

if __name__=="__main__": unittest.main()
