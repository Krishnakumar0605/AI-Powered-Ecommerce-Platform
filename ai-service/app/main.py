import os
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="Northstar AI Service", version="0.1.0")

class AssistantRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)

class AssistantResponse(BaseModel):
    answer: str
    tools_available: list[str]

@app.get("/health")
def health():
    return {"status": "ok", "service": "ai-service"}

@app.post("/assistant", response_model=AssistantResponse)
def assistant(payload: AssistantRequest, x_service_key: str | None = Header(default=None)):
    expected_key = os.getenv("AI_SERVICE_API_KEY")
    if expected_key and x_service_key != expected_key:
        raise HTTPException(status_code=401, detail="Invalid service key")
    # Model integration and safe tool execution are intentionally a later phase.
    return AssistantResponse(
        answer="I'm the Northstar shopping assistant foundation. Product discovery, inventory and order tools will be enabled in a later phase.",
        tools_available=["product_search (planned)", "order_status (planned)"]
    )
