
import osmnx as ox
import json
import gzip
import os

print("Loading Gharbia Governorate boundary...")

boundary = ox.geocode_to_gdf("الغربية، مصر")
polygon = boundary.geometry.iloc[0]

print("Downloading real road network...")

G = ox.graph_from_polygon(
    polygon,
    network_type="drive",
    simplify=True,
    retain_all=True
)

print("Preparing graph data...")

nodes = {}
adjacency = {}

for node, data in G.nodes(data=True):
    node_id = str(node)

    nodes[node_id] = {
        "lat": data["y"],
        "lon": data["x"]
    }

    adjacency[node_id] = []

for u, v, key, data in G.edges(keys=True, data=True):
    distance = float(data.get("length", 0))

    if "geometry" in data:
        geometry = [
            [lat, lon]
            for lon, lat in data["geometry"].coords
        ]
    else:
        geometry = [
            [G.nodes[u]["y"], G.nodes[u]["x"]],
            [G.nodes[v]["y"], G.nodes[v]["x"]]
        ]

    adjacency[str(u)].append({
        "to": str(v),
        "distance": distance,
        "geometry": geometry
    })

road_data = {
    "nodes": nodes,
    "adjacency": adjacency
}

output_path = os.path.join(
    os.path.dirname(__file__),
    "roads.json.gz"
)

print("Saving road network...")

with gzip.open(output_path, "wt", encoding="utf-8") as file:
    json.dump(road_data, file)

edge_count = sum(len(edges) for edges in adjacency.values())

print("\n========== RESULTS ==========")
print("Nodes:", len(nodes))
print("Edges:", edge_count)
print("File size:", round(os.path.getsize(output_path) / 1024 / 1024, 2), "MB")
print("Saved to:", output_path)
print("=============================")
