import importlib.util, unittest
from pathlib import Path
P=Path(__file__).with_name("osm_to_gta2_gmp.py")
spec=importlib.util.spec_from_file_location("gmp",P); gmp=importlib.util.module_from_spec(spec); spec.loader.exec_module(gmp)
class DirectedTrafficTests(unittest.TestCase):
    def fixture(self, bidirectional=False):
        rows=["0"*256 for _ in range(256)]
        row=list(rows[128])
        for x in range(25,129): row[x]="3"
        rows[128]="".join(row)
        raster={"grid_size":[256,256],"world_bounds":[0,0,10,10],"cell_size_world_units":10/256,"rows":rows}
        graph={"nodes":[{"id":"a","x":1.0,"y":5.0,"layer":0},{"id":"b","x":5.0,"y":5.0,"layer":0}],
               "edges":[{"from":"a","to":"b"}]}
        if bidirectional: graph["edges"].append({"from":"b","to":"a"})
        return raster,graph
    def test_one_way_emits_forward_only(self):
        raster,graph=self.fixture(); masks,stats=gmp.directed_arrow_masks(raster,graph)
        x,y=70,128
        self.assertTrue(masks[(x,y)] & 2)
        self.assertFalse(masks[(x,y)] & 1)
        self.assertEqual(stats["directed_graph_edges_used"],1)
    def test_two_way_emits_both_directions(self):
        raster,graph=self.fixture(True); masks,_=gmp.directed_arrow_masks(raster,graph)
        self.assertTrue(masks[(70,128)] & 2)
        self.assertTrue(masks[(70,128)] & 1)
    def test_arrows_never_leave_road_raster(self):
        raster,graph=self.fixture(); masks,_=gmp.directed_arrow_masks(raster,graph)
        road={(x,y) for y,row in enumerate(raster["rows"]) for x,c in enumerate(row) if c=="3"}
        bits=[(-1,0,1),(1,0,2),(0,-1,4),(0,1,8)]
        for (x,y),mask in masks.items():
            for dx,dy,bit in bits:
                if mask & bit: self.assertIn((x+dx,y+dy),road)
if __name__=="__main__": unittest.main()
