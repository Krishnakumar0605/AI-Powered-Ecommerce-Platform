from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="Northstar AI Service (experimental scaffold)", version="0.2.0")

class AssistantRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)

@app.get("/health")
def health():
    return {"status": "ok", "service": "experimental-ai-scaffold", "active": False}

@app.post("/assistant")
def assistant(payload: AssistantRequest):
    raise HTTPException(
        status_code=501,
        detail="This experimental FastAPI scaffold is not connected to the storefront. Use the Node.js /api/ai/assistant endpoint."
    )
