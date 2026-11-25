from __future__ import annotations

import os
from typing import Literal, Optional

import httpx
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

Provider = Literal["gemini", "openrouter"]

app = FastAPI(
    title="MULTI-AI API",
    version="1.0.0",
    description="Backend gateway for MULTI-AI. Provider keys are supplied per request and are not persisted."
)

def allowed_origins() -> list[str]:
    raw = os.getenv("FRONTEND_ORIGINS", "http://localhost:3000")
    return [item.strip() for item in raw.split(",") if item.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "X-Provider-Api-Key"],
)

class PromptRequest(BaseModel):
    provider: Provider
    model: str = Field(min_length=2, max_length=120)
    message: str = Field(min_length=1, max_length=12000)

class ChatResponse(BaseModel):
    answer: str
    provider: str
    model: str
    usage: Optional[dict] = None

class Stage(BaseModel):
    role: str
    content: str

class CollectiveResponse(BaseModel):
    answer: str
    stages: list[Stage]
    provider: str
    model: str

async def call_provider(provider: Provider, model: str, api_key: str, messages: list[dict]) -> tuple[str, Optional[dict]]:
    timeout = httpx.Timeout(75.0, connect=15.0)
    async with httpx.AsyncClient(timeout=timeout) as client:
        if provider == "openrouter":
            response = await client.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                    "HTTP-Referer": os.getenv("APP_PUBLIC_URL", "https://multi-ai.vercel.app"),
                    "X-Title": "MULTI-AI"
                },
                json={"model": model, "messages": messages, "temperature": 0.5}
            )
            if response.status_code >= 400:
                detail = provider_error(response)
                raise HTTPException(status_code=502, detail=f"OpenRouter: {detail}")
            data = response.json()
            try:
                answer = data["choices"][0]["message"]["content"]
            except (KeyError, IndexError, TypeError):
                raise HTTPException(status_code=502, detail="OpenRouter returned an unexpected response.")
            if isinstance(answer, list):
                answer = "\n".join(str(part.get("text", "")) for part in answer if isinstance(part, dict))
            return str(answer), data.get("usage")

        # Gemini REST API. The API key is sent only from this backend to Google's API.
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        contents = []
        system_parts = []
        for item in messages:
            role = item.get("role")
            content = str(item.get("content", ""))
            if role == "system":
                system_parts.append(content)
            else:
                contents.append({
                    "role": "model" if role == "assistant" else "user",
                    "parts": [{"text": content}]
                })
        payload = {"contents": contents, "generationConfig": {"temperature": 0.5}}
        if system_parts:
            payload["systemInstruction"] = {"parts": [{"text": "\n\n".join(system_parts)}]}
        response = await client.post(
            url,
            params={"key": api_key},
            json=payload
        )
        if response.status_code >= 400:
            detail = provider_error(response)
            raise HTTPException(status_code=502, detail=f"Gemini: {detail}")
        data = response.json()
        try:
            answer = data["candidates"][0]["content"]["parts"][0]["text"]
        except (KeyError, IndexError, TypeError):
            raise HTTPException(status_code=502, detail="Gemini returned no text. The response may have been blocked.")
        return str(answer), data.get("usageMetadata")

def provider_error(response: httpx.Response) -> str:
    try:
        body = response.json()
        err = body.get("error", {})
        message = err.get("message") or body.get("message")
        if message:
            return str(message)[:700]
    except Exception:
        pass
    return f"provider returned HTTP {response.status_code}"

def validate_request(request: PromptRequest, api_key: Optional[str]) -> str:
    key = (api_key or "").strip()
    if not key:
        raise HTTPException(status_code=401, detail="Missing provider API key. Add your own key in the connection panel.")
    if len(key) > 500:
        raise HTTPException(status_code=400, detail="API key has an invalid length.")
    if request.provider == "gemini" and not request.model.startswith("gemini-"):
        raise HTTPException(status_code=400, detail="Select a Gemini model when using the Gemini provider.")
    if request.provider == "openrouter" and "/" not in request.model:
        raise HTTPException(status_code=400, detail="Select an OpenRouter model in provider/model format.")
    return key

@app.get("/")
async def root():
    return {"service": "MULTI-AI API", "version": "1.0.0", "docs": "/docs"}

@app.get("/health")
async def health():
    return {"status": "ok", "service": "multi-ai-api"}

@app.post("/api/v1/chat", response_model=ChatResponse)
async def chat(request: PromptRequest, x_provider_api_key: Optional[str] = Header(default=None)):
    key = validate_request(request, x_provider_api_key)
    answer, usage = await call_provider(
        request.provider, request.model, key,
        [{"role": "user", "content": request.message}]
    )
    return ChatResponse(answer=answer, provider=request.provider, model=request.model, usage=usage)

@app.post("/api/v1/collective", response_model=CollectiveResponse)
async def collective(request: PromptRequest, x_provider_api_key: Optional[str] = Header(default=None)):
    """
    A bounded sequential agent workflow. One selected provider/model powers each role.
    Four model calls are made: Planner, Researcher, Critic, and Judge/Synthesizer.
    """
    key = validate_request(request, x_provider_api_key)
    stages: list[Stage] = []
    base = request.message

    planner, _ = await call_provider(request.provider, request.model, key, [
        {"role": "system", "content": "You are the Planner agent. Break the user's task into a concise plan, identify what evidence or reasoning is needed, and flag ambiguity. Do not answer the whole task yet."},
        {"role": "user", "content": base}
    ])
    stages.append(Stage(role="Planner", content=planner[:7000]))

    researcher, _ = await call_provider(request.provider, request.model, key, [
        {"role": "system", "content": "You are the Research and Analysis agent. Produce the strongest useful analysis for the task. Be explicit about assumptions and uncertainty. Do not invent sources or facts."},
        {"role": "user", "content": f"User task:\n{base}\n\nPlanner notes:\n{planner}"}
    ])
    stages.append(Stage(role="Researcher", content=researcher[:9000]))

    critic, _ = await call_provider(request.provider, request.model, key, [
        {"role": "system", "content": "You are the Critic agent. Review the proposed analysis for factual gaps, weak reasoning, contradictions, safety concerns, and missing caveats. Give concise actionable corrections."},
        {"role": "user", "content": f"User task:\n{base}\n\nPlanner:\n{planner}\n\nResearcher:\n{researcher}"}
    ])
    stages.append(Stage(role="Critic", content=critic[:7000]))

    final, _ = await call_provider(request.provider, request.model, key, [
        {"role": "system", "content": "You are the Judge and Synthesizer. Evaluate the planner, researcher, and critic contributions. Resolve disagreements using evidence and sound reasoning, not confidence alone. If information is uncertain, say so. Produce one clear, useful final answer to the user. Do not claim external verification or tool use that did not occur."},
        {"role": "user", "content": f"Original task:\n{base}\n\nPlanner contribution:\n{planner}\n\nResearch contribution:\n{researcher}\n\nCritic review:\n{critic}\n\nSynthesize the strongest defensible answer. Mention material uncertainty."}
    ])
    stages.append(Stage(role="Judge & Synthesizer", content=final[:12000]))
    return CollectiveResponse(answer=final, stages=stages, provider=request.provider, model=request.model)
