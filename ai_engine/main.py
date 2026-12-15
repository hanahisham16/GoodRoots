
import math
import heapq
import gzip
import json
import os

from collections import deque

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# ==========================================
# 1. FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="GoodRoots AI Engine",
    description="AI-powered food donation matching and road routing system",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://good-roots-three.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# 2. KNOWLEDGE BASE
# ==========================================

knowledge_base = {
    "rules": [
        "The charity must be active.",
        "The charity must need the donated food.",
        "The charity must have enough capacity.",
        "The charity must collect food before expiration."
    ]
}


# ==========================================
# 3. INPUT DATA MODELS
# ==========================================

class Donation(BaseModel):
    id: str | int
    food: str
    quantity: float = Field(gt=0)
    location: str
    expiry_days: int = Field(ge=0)


class Charity(BaseModel):
    id: str | int | None = None
    name: str = "Charity"
    needs: list[str] = Field(default_factory=list)
    location: str = ""
    capacity: float | None = Field(default=None, ge=0)
    pickup_days: int | None = Field(default=None, ge=0)
    active: bool = True


class RecommendationRequest(BaseModel):
    charity: Charity
    donations: list[Donation]


class RouteRequest(BaseModel):
    start: str
    goal: str


class GPSRouteRequest(BaseModel):
    start_latitude: float = Field(ge=-90, le=90)
    start_longitude: float = Field(ge=-180, le=180)
    goal_latitude: float = Field(ge=-90, le=90)
    goal_longitude: float = Field(ge=-180, le=180)


# ==========================================
# 4. SAMPLE ROAD MAP (GRAPH)
# ==========================================

coordinates = {
    "Tanta": (0, 0),
    "Crossroad_A": (2, 0),
    "Crossroad_B": (4, 0),
    "Mahalala": (6, 0),
    "Charity_A": (1, 2),
    "Charity_B": (6, 2),
    "Charity_C": (3, 2)
}

graph = {node: [] for node in coordinates}


def add_road(node1, node2):
    x1, y1 = coordinates[node1]
    x2, y2 = coordinates[node2]

    distance = math.sqrt(
        (x2 - x1) ** 2 + (y2 - y1) ** 2
    )

    graph[node1].append((node2, distance))
    graph[node2].append((node1, distance))


add_road("Tanta", "Crossroad_A")
add_road("Crossroad_A", "Crossroad_B")
add_road("Crossroad_B", "Mahalala")
add_road("Tanta", "Charity_A")
add_road("Crossroad_A", "Charity_C")
add_road("Mahalala", "Charity_B")


# ==========================================
# 5. REAL ROAD NETWORK - GHARBIA
# ==========================================

ROAD_FILE = os.path.join(
    os.path.dirname(__file__),
    "roads.json.gz"
)

road_nodes = {}
road_graph = {}

try:
    with gzip.open(ROAD_FILE, "rt", encoding="utf-8") as file:
        road_data = json.load(file)

    road_nodes = road_data["nodes"]
    road_graph = road_data["adjacency"]

    print("Gharbia road network loaded successfully!")
    print("Road nodes:", len(road_nodes))

    print(
        "Road edges:",
        sum(len(edges) for edges in road_graph.values())
    )

except Exception as error:
    print("Road network loading failed:", error)


# ==========================================
# 6. CONSTRAINTS
# ==========================================

def check_constraints(donation, charity):

    if not charity.active:
        return False

    if donation.food.strip().casefold() not in [
        food.strip().casefold() for food in charity.needs
    ]:
        return False

    if (
        charity.capacity is not None
        and donation.quantity > charity.capacity
    ):
        return False

    if (
        charity.pickup_days is not None
        and charity.pickup_days > donation.expiry_days
    ):
        return False

    return True


# ==========================================
# 7. FOOD MATCHING AGENT
# ==========================================

def food_matching_agent(donations, charity):

    suitable_donations = []

    for donation in donations:
        if check_constraints(donation, charity):
            suitable_donations.append(donation)

    return suitable_donations


# ==========================================
# 8. URGENCY
# ==========================================

def get_urgency(donation):

    if donation.expiry_days <= 1:
        return "High"

    elif donation.expiry_days <= 3:
        return "Medium"

    else:
        return "Low"


# ==========================================
# 9. REASONING AND RECOMMENDATION SCORE
# ==========================================

def reasoning(donation, charity):

    score = 50
    reasons = []
    uncertainties = []

    reasons.append("Food category matches charity needs.")

    if (
        charity.location.strip().casefold()
        == donation.location.strip().casefold()
    ):
        score += 25
        reasons.append(
            "Donation and charity are in the same area."
        )

    if donation.expiry_days <= 1:
        score += 20
        reasons.append(
            "Donation has high expiration urgency."
        )

    elif donation.expiry_days <= 3:
        score += 15
        reasons.append(
            "Donation has medium expiration urgency."
        )

    else:
        score += 10
        reasons.append(
            "Donation has more time before expiration."
        )

    if charity.capacity is not None:
        reasons.append(
            "Donation quantity fits charity capacity."
        )
    else:
        uncertainties.append(
            "Charity capacity is unknown."
        )

    if charity.pickup_days is not None:
        reasons.append(
            "Charity can collect before expiration."
        )
    else:
        uncertainties.append(
            "Charity pickup time is unknown."
        )

    return {
        "donation_id": donation.id,
        "food": donation.food,
        "quantity": donation.quantity,
        "location": donation.location,
        "expiry_days": donation.expiry_days,
        "urgency": get_urgency(donation),
        "score": score,
        "reasons": reasons,
        "uncertainties": uncertainties,
        "has_uncertainty": len(uncertainties) > 0
    }


# ==========================================
# 10. SAMPLE GRAPH SEARCH ALGORITHMS
# ==========================================

def heuristic(node, goal):

    x1, y1 = coordinates[node]
    x2, y2 = coordinates[goal]

    return math.sqrt(
        (x2 - x1) ** 2 + (y2 - y1) ** 2
    )


def bfs_search(start, goal):

    queue = deque([[start]])
    visited = {start}

    while queue:

        path = queue.popleft()
        current = path[-1]

        if current == goal:
            return path

        for neighbor, distance in graph[current]:

            if neighbor not in visited:
                visited.add(neighbor)
                queue.append(path + [neighbor])

    return None


def dfs_search(start, goal):

    stack = [[start]]
    visited = set()

    while stack:

        path = stack.pop()
        current = path[-1]

        if current == goal:
            return path

        if current in visited:
            continue

        visited.add(current)

        for neighbor, distance in reversed(graph[current]):

            if neighbor not in visited:
                stack.append(path + [neighbor])

    return None


def greedy_search(start, goal):

    priority_queue = [
        (heuristic(start, goal), start, [start], 0)
    ]

    visited = set()

    while priority_queue:

        h, current, path, cost = heapq.heappop(
            priority_queue
        )

        if current == goal:
            return path, cost

        if current in visited:
            continue

        visited.add(current)

        for neighbor, distance in graph[current]:

            if neighbor not in visited:

                new_cost = cost + distance

                heapq.heappush(
                    priority_queue,
                    (
                        heuristic(neighbor, goal),
                        neighbor,
                        path + [neighbor],
                        new_cost
                    )
                )

    return None, float("inf")


def a_star_search(start, goal):

    priority_queue = [
        (heuristic(start, goal), 0, start, [start])
    ]

    best_cost = {start: 0}

    while priority_queue:

        f, cost, current, path = heapq.heappop(
            priority_queue
        )

        if cost > best_cost.get(current, float("inf")):
            continue

        if current == goal:
            return path, cost

        for neighbor, distance in graph[current]:

            new_cost = cost + distance

            if new_cost < best_cost.get(
                neighbor, float("inf")
            ):

                best_cost[neighbor] = new_cost

                new_f = (
                    new_cost + heuristic(neighbor, goal)
                )

                heapq.heappush(
                    priority_queue,
                    (
                        new_f,
                        new_cost,
                        neighbor,
                        path + [neighbor]
                    )
                )

    return None, float("inf")


# ==========================================
# 11. REAL ROAD SEARCH SETTINGS
# ==========================================

EARTH_RADIUS = 6371000
MAX_NEAREST_DISTANCE = 5000
MAX_EXPANSIONS = 200000


# ==========================================
# 12. DISTANCE AND HEURISTIC
# ==========================================

def haversine(lat1, lon1, lat2, lon2):

    lat1 = math.radians(lat1)
    lon1 = math.radians(lon1)
    lat2 = math.radians(lat2)
    lon2 = math.radians(lon2)

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1) * math.cos(lat2)
        * math.sin(dlon / 2) ** 2
    )

    return 2 * EARTH_RADIUS * math.asin(
        math.sqrt(a)
    )


def get_road_heuristic(node, goal):

    start_data = road_nodes[node]
    goal_data = road_nodes[goal]

    return haversine(
        start_data["lat"],
        start_data["lon"],
        goal_data["lat"],
        goal_data["lon"]
    )


# ==========================================
# 13. FIND NEAREST ROAD NODE
# ==========================================

def nearest_road_node(latitude, longitude):

    nearest_node = None
    minimum_distance = float("inf")

    for node_id, data in road_nodes.items():

        distance = haversine(
            latitude,
            longitude,
            data["lat"],
            data["lon"]
        )

        if distance < minimum_distance:
            minimum_distance = distance
            nearest_node = node_id

    if (
        nearest_node is None
        or minimum_distance > MAX_NEAREST_DISTANCE
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "No road node found within 5 km "
                "of the requested location."
            )
        )

    return nearest_node, minimum_distance


# ==========================================
# 14. RECONSTRUCT PATH
# ==========================================

def reconstruct_path(parent, start, goal):

    path = []
    current = goal

    while current is not None:

        path.append(current)

        if current == start:
            break

        current = parent.get(current)

    if not path or path[-1] != start:
        return None

    return list(reversed(path))


# ==========================================
# 15. GET PATH DISTANCE
# ==========================================

def get_path_distance(path):

    total = 0

    for index in range(len(path) - 1):

        current = path[index]
        neighbor = path[index + 1]

        edges = [
            edge
            for edge in road_graph[current]
            if edge["to"] == neighbor
        ]

        if not edges:
            return float("inf")

        selected_edge = min(
            edges,
            key=lambda edge: edge["distance"]
        )

        total += selected_edge["distance"]

    return total


# ==========================================
# 16. BFS ON REAL ROAD NETWORK
# ==========================================

def bfs_road_search(start, goal):

    queue = deque([start])

    visited = {start}
    parent = {start: None}

    expansions = 0

    while queue:

        current = queue.popleft()
        expansions += 1

        if current == goal:
            return (
                reconstruct_path(parent, start, goal),
                expansions,
                True
            )

        if expansions >= MAX_EXPANSIONS:
            break

        for edge in road_graph[current]:

            neighbor = edge["to"]

            if neighbor not in visited:

                visited.add(neighbor)
                parent[neighbor] = current
                queue.append(neighbor)

    return None, expansions, False


# ==========================================
# 17. DFS ON REAL ROAD NETWORK
# ==========================================

def dfs_road_search(start, goal):

    stack = [start]

    visited = {start}
    parent = {start: None}

    expansions = 0

    while stack:

        current = stack.pop()
        expansions += 1

        if current == goal:
            return (
                reconstruct_path(parent, start, goal),
                expansions,
                True
            )

        if expansions >= MAX_EXPANSIONS:
            break

        for edge in reversed(road_graph[current]):

            neighbor = edge["to"]

            if neighbor not in visited:

                visited.add(neighbor)
                parent[neighbor] = current
                stack.append(neighbor)

    return None, expansions, False


# ==========================================
# 18. GREEDY BEST-FIRST ON REAL ROAD NETWORK
# ==========================================

def greedy_road_search(start, goal):

    priority_queue = [
        (
            get_road_heuristic(start, goal),
            start
        )
    ]

    visited = set()
    parent = {start: None}

    expansions = 0

    while priority_queue:

        h, current = heapq.heappop(priority_queue)

        if current in visited:
            continue

        visited.add(current)
        expansions += 1

        if current == goal:
            return (
                reconstruct_path(parent, start, goal),
                expansions,
                True
            )

        if expansions >= MAX_EXPANSIONS:
            break

        for edge in road_graph[current]:

            neighbor = edge["to"]

            if neighbor not in visited:

                if neighbor not in parent:
                    parent[neighbor] = current

                heapq.heappush(
                    priority_queue,
                    (
                        get_road_heuristic(neighbor, goal),
                        neighbor
                    )
                )

    return None, expansions, False


# ==========================================
# 19. A* ON REAL ROAD NETWORK
# ==========================================

def a_star_road_search(start, goal):

    priority_queue = [
        (
            get_road_heuristic(start, goal),
            0,
            start
        )
    ]

    best_cost = {start: 0}
    parent = {start: None}

    expansions = 0

    while priority_queue:

        f_score, cost, current = heapq.heappop(
            priority_queue
        )

        if cost > best_cost.get(
            current,
            float("inf")
        ):
            continue

        expansions += 1

        if current == goal:
            return (
                reconstruct_path(parent, start, goal),
                expansions,
                True
            )

        if expansions >= MAX_EXPANSIONS:
            break

        for edge in road_graph[current]:

            neighbor = edge["to"]
            new_cost = cost + edge["distance"]

            if new_cost < best_cost.get(
                neighbor,
                float("inf")
            ):

                best_cost[neighbor] = new_cost
                parent[neighbor] = current

                new_f = (
                    new_cost
                    + get_road_heuristic(neighbor, goal)
                )

                heapq.heappush(
                    priority_queue,
                    (
                        new_f,
                        new_cost,
                        neighbor
                    )
                )

    return None, expansions, False


# ==========================================
# 20. BUILD ROUTE COORDINATES
# ==========================================

def build_route_coordinates(path):

    if not path:
        return []

    route_coordinates = []

    for index in range(len(path) - 1):

        current = path[index]
        neighbor = path[index + 1]

        edges = [
            edge
            for edge in road_graph[current]
            if edge["to"] == neighbor
        ]

        if not edges:
            continue

        selected_edge = min(
            edges,
            key=lambda edge: edge["distance"]
        )

        geometry = selected_edge.get("geometry", [])

        start_node = road_nodes[current]
        end_node = road_nodes[neighbor]

        if not geometry:

            geometry = [
                [start_node["lat"], start_node["lon"]],
                [end_node["lat"], end_node["lon"]]
            ]

        # Check whether geometry starts at the current node.

        start_distance = haversine(
            geometry[0][0],
            geometry[0][1],
            start_node["lat"],
            start_node["lon"]
        )

        end_distance = haversine(
            geometry[-1][0],
            geometry[-1][1],
            start_node["lat"],
            start_node["lon"]
        )

        if end_distance < start_distance:
            geometry = list(reversed(geometry))

        # Avoid duplicate points between road segments.

        if route_coordinates:

            last_point = route_coordinates[-1]

            first_distance = haversine(
                last_point[0],
                last_point[1],
                geometry[0][0],
                geometry[0][1]
            )

            if first_distance < 1:
                geometry = geometry[1:]

        route_coordinates.extend(geometry)

    if len(path) == 1:

        node = road_nodes[path[0]]

        route_coordinates = [
            [node["lat"], node["lon"]]
        ]

    return route_coordinates


# ==========================================
# 21. FORMAT ALGORITHM RESULT
# ==========================================

def format_road_result(
    path,
    expansions,
    completed,
    include_coordinates=False
):

    if not path:

        return {
            "status": (
                "not_found"
                if completed
                else "limit_reached"
            ),
            "path": None,
            "coordinates": [],
            "distance_meters": None,
            "distance_km": None,
            "nodes_visited": expansions
        }

    distance = get_path_distance(path)

    return {
        "status": "success",
        "path": path,

        "coordinates": (
            build_route_coordinates(path)
            if include_coordinates
            else []
        ),

        "distance_meters": round(distance, 2),
        "distance_km": round(distance / 1000, 2),
        "nodes_visited": expansions
    }


# ==========================================
# 22. API HOME
# ==========================================

@app.get("/")
def home():

    return {
        "message": "GoodRoots AI Engine is running!",
        "status": "success",
        "road_network_loaded": bool(road_nodes),
        "road_nodes": len(road_nodes)
    }


# ==========================================
# 23. FOOD RECOMMENDATIONS API
# ==========================================

@app.post("/recommendations")
def get_recommendations(request: RecommendationRequest):

    charity = request.charity
    donations = request.donations

    if not charity.active:

        return {
            "charity": charity.name,
            "recommendations": [],
            "message": "This charity is inactive."
        }

    suitable = food_matching_agent(
        donations,
        charity
    )

    recommendations = []

    for donation in suitable:

        result = reasoning(
            donation,
            charity
        )

        recommendations.append(result)

    recommendations.sort(
        key=lambda item: (
            -item["score"],
            item["expiry_days"]
        )
    )

    return {
        "charity": charity.name,
        "total_donations": len(donations),
        "matched_donations": len(recommendations),
        "recommendations": recommendations
    }


# ==========================================
# 24. OLD SEARCH ALGORITHMS DEMO API
# ==========================================

@app.post("/demo/route")
def demo_route(request: RouteRequest):

    start = request.start
    goal = request.goal

    if start not in graph or goal not in graph:

        raise HTTPException(
            status_code=400,
            detail="Unknown map location."
        )

    bfs_path = bfs_search(start, goal)
    dfs_path = dfs_search(start, goal)

    greedy_path, greedy_cost = greedy_search(
        start,
        goal
    )

    astar_path, astar_cost = a_star_search(
        start,
        goal
    )

    return {
        "start": start,
        "goal": goal,

        "bfs": bfs_path,
        "dfs": dfs_path,

        "greedy": {
            "path": greedy_path,
            "cost": round(greedy_cost, 2)
        },

        "a_star": {
            "path": astar_path,
            "cost": round(astar_cost, 2)
        }
    }


# ==========================================
# 25. REAL GPS ROUTING API
# ==========================================

@app.post("/route/search")
def search_real_route(request: GPSRouteRequest):

    if not road_nodes:

        raise HTTPException(
            status_code=503,
            detail="Road network is not available."
        )

    start, start_snap_distance = nearest_road_node(
        request.start_latitude,
        request.start_longitude
    )

    goal, goal_snap_distance = nearest_road_node(
        request.goal_latitude,
        request.goal_longitude
    )

    if start == goal:

        raise HTTPException(
            status_code=400,
            detail="Start and destination are too close."
        )

    # Run the four search algorithms.

    bfs_path, bfs_expansions, bfs_completed = (
        bfs_road_search(start, goal)
    )

    dfs_path, dfs_expansions, dfs_completed = (
        dfs_road_search(start, goal)
    )

    greedy_path, greedy_expansions, greedy_completed = (
        greedy_road_search(start, goal)
    )

    astar_path, astar_expansions, astar_completed = (
        a_star_road_search(start, goal)
    )

    return {
        "start_node": start,
        "goal_node": goal,

        "start_snap_distance_meters": round(
            start_snap_distance,
            2
        ),

        "goal_snap_distance_meters": round(
            goal_snap_distance,
            2
        ),

        "algorithms": {

            # BFS: metrics only, no map coordinates.

            "bfs": format_road_result(
                bfs_path,
                bfs_expansions,
                bfs_completed
            ),

            # DFS: metrics only, no map coordinates.

            "dfs": format_road_result(
                dfs_path,
                dfs_expansions,
                dfs_completed
            ),

            # Greedy: metrics only, no map coordinates.

            "greedy": format_road_result(
                greedy_path,
                greedy_expansions,
                greedy_completed
            ),

            # A*: metrics and map coordinates.

            "a_star": format_road_result(
                astar_path,
                astar_expansions,
                astar_completed,
                include_coordinates=True
            )
        }
    }
