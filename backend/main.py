from fastapi import FastAPI,HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from parser import CodeParser
from retriever import HybridRetriever

app = FastAPI(title="Code GPS API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

retriever=HybridRetriever()

class IngestRequest(BaseModel):
    repo_path : str

class AskRequest(BaseModel):
    question:str
    top_k: int = 2


@app.post("/ingest")
def ingest_repo(req: IngestRequest):
    chunks=CodeParser(req.repo_path).parse_repo()
    if not chunks:
        raise HTTPException(status_code=400,detail="No Python files found at that path. Please check your input path")

    retriever.index_chunks(chunks)
    return{
        "status":"indexed",
        "functions_indexed":len(chunks),
    }

@app.post("/ask")
def ask_question(req:AskRequest):
    if not retriever.chunks:
        raise HTTPException(status_code=500,detail="index a repo first using /ingest.")

    matches = retriever.search(req.question,top_k=req.top_k)
    return{
        "question":req.question,
        "matches": matches,
    }