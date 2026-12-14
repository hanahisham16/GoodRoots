
import math
import heapq
from collections import deque

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# ==========================================
# 1. FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="GoodRoots AI Engine",
    description="AI-powered food donation matching system",
    version="1.0.0"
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
# 5. CONSTRAINTS
# ==========================================

def check_constraints(donation, charity):

    if not charity.active:
        return False

    if donation.food.casefold() not in [
        food.casefold() for food in charity.needs
    ]:
        return False

    # Unknown capacity does not automatically reject.
    if (
        charity.capacity is not None
        and donation.quantity > charity.capacity
    ):
        return False

    # Unknown pickup days does not automatically reject.
    if (
        charity.pickup_days is not None
        and charity.pickup_days > donation.expiry_days
    ):
        return False

    return True


# ==========================================
# 6. FOOD MATCHING AGENT
# ==========================================

def food_matching_agent(donations, charity):

    suitable_donations = []

    for donation in donations:

        if check_constraints(donation, charity):
            suitable_donations.append(donation)

    return suitable_donations


# ==========================================
# 7. URGENCY
# ==========================================

def get_urgency(donation):
    if donation.expiry_days <= 1:
        return "High"
    elif donation.expiry_days <= 3:
        return "Medium"
    else:
        return "Low"


# ==========================================
# 8. REASONING AND RECOMMENDATION SCORE
# ==========================================


def reasoning(donation, charity):

    score = 50
    reasons = []
    uncertainties = []

    reasons.append("Food category matches charity needs.")

    if charity.location.strip().casefold() == donation.location.strip().casefold():
        score += 25
        reasons.append("Donation and charity are in the same area.")

    if donation.expiry_days <= 1:
        score += 20
        reasons.append("Donation has high expiration urgency.")

    elif donation.expiry_days <= 3:
        score += 15
        reasons.append("Donation has medium expiration urgency.")

    else:
        score += 10
        reasons.append("Donation has more time before expiration.")

    if charity.capacity is not None:
        reasons.append("Donation quantity fits charity capacity.")
    else:
        uncertainties.append("Charity capacity is unknown.")

    if charity.pickup_days is not None:
        reasons.append("Charity can collect before expiration.")
    else:
        uncertainties.append("Charity pickup time is unknown.")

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
# 9. HEURISTIC FUNCTION
# ==========================================

def heuristic(node, goal):

    x1, y1 = coordinates[node]
    x2, y2 = coordinates[goal]

    return math.sqrt(
        (x2 - x1) ** 2 + (y2 - y1) ** 2
    )


# ==========================================
# 10. BFS SEARCH
# ==========================================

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


# ==========================================
# 11. DFS SEARCH
# ==========================================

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


# ==========================================
# 12. GREEDY BEST-FIRST SEARCH
# ==========================================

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


# ==========================================
# 13. A* SEARCH
# ==========================================

def a_star_search(start, goal):

    priority_queue = [
        (heuristic(start, goal), 0, start, [start])
    ]

    best_cost = {start: 0}

    while priority_queue:

        f, cost, current, path = heapq.heappop(
            priority_queue
        )

        if current == goal:
            return path, cost

        if cost > best_cost.get(current, float("inf")):
            continue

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
# 14. API HOME
# ==========================================

@app.get("/")
def home():

    return {
        "message": "GoodRoots AI Engine is running!",
        "status": "success"
    }


# ==========================================
# 15. FOOD RECOMMENDATIONS API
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

    suitable = food_matching_agent(donations, charity)

    recommendations = []

    for donation in suitable:

        result = reasoning(donation, charity)
        recommendations.append(result)

    # Highest recommendation score comes first.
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
# 16. SEARCH ALGORITHMS DEMO API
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

    greedy_path, greedy_cost = greedy_search(start, goal)
    astar_path, astar_cost = a_star_search(start, goal)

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
