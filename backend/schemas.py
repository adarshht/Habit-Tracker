from pydantic import BaseModel
from typing import Dict, Optional

class HabitBase(BaseModel):
    name: str
    icon: str
    done: Dict[str, bool] = {}

class HabitCreate(HabitBase):
    pass

class HabitUpdate(BaseModel):
    name: Optional[str] = None
    icon: Optional[str] = None
    done: Optional[Dict[str, bool]] = None

class Habit(HabitBase):
    id: int

    class Config:
        from_attributes = True

class TaskBase(BaseModel):
    text: str
    priority: str
    cat: str
    done: bool = False
    date: str

class TaskCreate(TaskBase):
    pass

class TaskUpdate(BaseModel):
    text: Optional[str] = None
    priority: Optional[str] = None
    cat: Optional[str] = None
    done: Optional[bool] = None
    date: Optional[str] = None

class Task(TaskBase):
    id: int

    class Config:
        from_attributes = True
