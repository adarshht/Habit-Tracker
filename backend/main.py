from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List
import schemas

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage
habits_db = []
tasks_db = []

habit_id_counter = 1
task_id_counter = 1

# --- Habits ---

@app.get("/api/habits", response_model=List[schemas.Habit])
def read_habits():
    return habits_db

@app.post("/api/habits", response_model=schemas.Habit)
def create_habit(habit: schemas.HabitCreate):
    global habit_id_counter
    new_habit = habit.model_dump()
    new_habit["id"] = habit_id_counter
    habit_id_counter += 1
    habits_db.append(new_habit)
    return new_habit

@app.put("/api/habits/{habit_id}", response_model=schemas.Habit)
def update_habit(habit_id: int, habit: schemas.HabitUpdate):
    for idx, db_habit in enumerate(habits_db):
        if db_habit["id"] == habit_id:
            update_data = habit.model_dump(exclude_unset=True)
            if "done" in update_data:
                # Merge dicts
                new_done = dict(db_habit.get("done", {}))
                new_done.update(update_data["done"])
                update_data["done"] = new_done
            
            habits_db[idx].update(update_data)
            return habits_db[idx]
            
    raise HTTPException(status_code=404, detail="Habit not found")

@app.delete("/api/habits/{habit_id}")
def delete_habit(habit_id: int):
    global habits_db
    for db_habit in habits_db:
        if db_habit["id"] == habit_id:
            habits_db = [h for h in habits_db if h["id"] != habit_id]
            return {"ok": True}
    raise HTTPException(status_code=404, detail="Habit not found")

# --- Tasks ---

@app.get("/api/tasks", response_model=List[schemas.Task])
def read_tasks():
    # Sort tasks descending by ID to match previous behavior
    return sorted(tasks_db, key=lambda x: x["id"], reverse=True)

@app.post("/api/tasks", response_model=schemas.Task)
def create_task(task: schemas.TaskCreate):
    global task_id_counter
    new_task = task.model_dump()
    new_task["id"] = task_id_counter
    task_id_counter += 1
    tasks_db.append(new_task)
    return new_task

@app.put("/api/tasks/{task_id}", response_model=schemas.Task)
def update_task(task_id: int, task: schemas.TaskUpdate):
    for idx, db_task in enumerate(tasks_db):
        if db_task["id"] == task_id:
            update_data = task.model_dump(exclude_unset=True)
            tasks_db[idx].update(update_data)
            return tasks_db[idx]
    raise HTTPException(status_code=404, detail="Task not found")

@app.delete("/api/tasks/{task_id}")
def delete_task(task_id: int):
    global tasks_db
    for db_task in tasks_db:
        if db_task["id"] == task_id:
            tasks_db = [t for t in tasks_db if t["id"] != task_id]
            return {"ok": True}
    raise HTTPException(status_code=404, detail="Task not found")
