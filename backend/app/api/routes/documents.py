"""Document upload and RAG analysis routes."""
from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.api.deps import get_current_user
from app.core.config import settings
from app.db.base import get_db
from app.db.models.memory import Document
from app.db.models.user import User
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/documents", tags=["Documents"])

ALLOWED_EXTENSIONS = {"pdf", "docx", "txt", "md", "csv", "doc"}

CONTENT_TYPE_MAP = {
    "application/pdf": "pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "application/msword": "docx",
    "text/plain": "txt",
    "text/markdown": "md",
    "text/x-markdown": "md",
    "text/csv": "csv",
    "application/csv": "csv",
    "application/octet-stream": None,  # fall back to extension
}


class DocumentResponse(BaseModel):
    id: uuid.UUID
    filename: str
    original_name: str
    file_type: str
    file_size: int
    status: str
    chunk_count: int
    page_count: Optional[int]
    summary: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class DocumentQueryRequest(BaseModel):
    query: str
    document_id: Optional[str] = None
    top_k: int = 5


class DocumentQueryResponse(BaseModel):
    query: str
    answer: str
    sources: list[dict]
    tokens_used: int


@router.post("/upload", response_model=DocumentResponse, status_code=201)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Determine file type from extension (more reliable than MIME type)
    original_name = file.filename or "upload"
    ext = original_name.rsplit(".", 1)[-1].lower() if "." in original_name else ""

    # Try MIME type first, fall back to extension
    file_type = CONTENT_TYPE_MAP.get(file.content_type or "")
    if file_type is None:
        file_type = ext if ext in ALLOWED_EXTENSIONS else None

    if not file_type:
        raise HTTPException(
            status_code=400,
            detail=f"File type '{ext}' not supported. Allowed: {sorted(ALLOWED_EXTENSIONS)}",
        )

    content = await file.read()
    if len(content) > settings.max_file_size_bytes:
        raise HTTPException(status_code=413, detail=f"File too large. Max {settings.MAX_FILE_SIZE_MB} MB.")
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="File is empty.")

    # Save file
    upload_dir = Path(settings.UPLOAD_DIR) / str(current_user.id)
    upload_dir.mkdir(parents=True, exist_ok=True)
    file_id = uuid.uuid4()
    filename = f"{file_id}.{file_type}"
    file_path = upload_dir / filename

    with open(file_path, "wb") as f:
        f.write(content)

    doc = Document(
        user_id=str(current_user.id),
        filename=filename,
        original_name=original_name,
        file_type=file_type,
        file_size=len(content),
        file_path=str(file_path),
        status="processing",
    )
    db.add(doc)
    await db.flush()
    await db.refresh(doc)

    background_tasks.add_task(_process_document, str(doc.id), str(file_path), file_type)
    return doc


async def _process_document(doc_id: str, file_path: str, file_type: str):
    """Background: extract text, chunk, embed (if LLM key set), mark ready."""
    from app.db.base import AsyncSessionLocal
    from app.db.models.memory import DocumentChunk
    from app.core.config import settings

    has_llm = (
        settings.OPENROUTER_API_KEY
        and settings.OPENROUTER_API_KEY != "your-openrouter-api-key-here"
    )

    async with AsyncSessionLocal() as db:
        doc = None
        try:
            result = await db.execute(select(Document).where(Document.id == doc_id))
            doc = result.scalar_one_or_none()
            if not doc:
                return

            # 1. Extract text
            text = _extract_text(file_path, file_type)
            if not text.strip():
                doc.status = "failed"
                await db.commit()
                return

            # 2. Chunk
            chunks = _chunk_text(text, chunk_size=800, overlap=100)
            doc.chunk_count = len(chunks)
            doc.page_count = text.count("\f") + 1

            # 3. Embeddings + summary (only when API key is configured)
            if has_llm:
                try:
                    from app.agents.llm_client import LLMClient
                    llm = LLMClient()

                    batch_size = 20
                    for i in range(0, len(chunks), batch_size):
                        batch = chunks[i:i + batch_size]
                        embeddings = await llm.embed(batch)
                        for j, (chunk_text, embedding) in enumerate(zip(batch, embeddings)):
                            db.add(DocumentChunk(
                                document_id=doc.id,
                                chunk_index=i + j,
                                content=chunk_text,
                                token_count=len(chunk_text.split()),
                                embedding=embedding,
                            ))

                    summary_resp = await llm.chat([
                        {"role": "system", "content": "Summarise the following document in 3-5 sentences."},
                        {"role": "user",   "content": text[:3000]},
                    ])
                    doc.summary = summary_resp["content"]

                except Exception as llm_err:
                    # LLM failed — still save plain chunks without embeddings
                    for i, chunk_text in enumerate(chunks):
                        db.add(DocumentChunk(
                            document_id=doc.id,
                            chunk_index=i,
                            content=chunk_text,
                            token_count=len(chunk_text.split()),
                            embedding=None,
                        ))
            else:
                # No LLM key — save chunks without embeddings
                for i, chunk_text in enumerate(chunks):
                    db.add(DocumentChunk(
                        document_id=doc.id,
                        chunk_index=i,
                        content=chunk_text,
                        token_count=len(chunk_text.split()),
                        embedding=None,
                    ))
                doc.summary = f"Document processed ({len(chunks)} chunks). Configure OPENROUTER_API_KEY in backend/.env to enable AI summaries and semantic search."

            doc.status = "ready"
            doc.processed_at = datetime.now(timezone.utc)
            await db.commit()

        except Exception as e:
            if doc:
                doc.status = "failed"
                await db.commit()


def _extract_text(file_path: str, file_type: str) -> str:
    try:
        if file_type == "pdf":
            from pypdf import PdfReader
            reader = PdfReader(file_path)
            return "\f".join(page.extract_text() or "" for page in reader.pages)
        elif file_type == "docx":
            from docx import Document as DocxDoc
            doc = DocxDoc(file_path)
            return "\n".join(p.text for p in doc.paragraphs)
        elif file_type in ("txt", "md", "csv"):
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                return f.read()
    except Exception:
        return ""
    return ""


def _chunk_text(text: str, chunk_size: int = 800, overlap: int = 100) -> list[str]:
    words = text.split()
    chunks = []
    start = 0
    while start < len(words):
        end = start + chunk_size
        chunks.append(" ".join(words[start:end]))
        start += chunk_size - overlap
    return chunks


@router.get("/", response_model=list[DocumentResponse])
async def list_documents(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Document)
        .where(Document.user_id == str(current_user.id))
        .order_by(Document.created_at.desc())
        .limit(50)
    )
    return list(result.scalars().all())


@router.post("/query", response_model=DocumentQueryResponse)
async def query_documents(
    body: DocumentQueryRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """RAG: retrieve relevant chunks and answer the query."""
    from app.db.models.memory import DocumentChunk
    from app.agents.llm_client import LLMClient
    import numpy as np

    llm = LLMClient()

    # Embed query
    query_embedding = (await llm.embed([body.query]))[0]

    # Fetch chunks for user's documents
    q = (
        select(DocumentChunk, Document)
        .join(Document, DocumentChunk.document_id == Document.id)
        .where(Document.user_id == str(current_user.id), Document.status == "ready")
    )
    if body.document_id:
        q = q.where(Document.id == body.document_id)

    result = await db.execute(q.limit(500))
    rows = result.all()

    if not rows:
        raise HTTPException(status_code=404, detail="No indexed documents found.")

    # Cosine similarity ranking
    def cosine_sim(a, b):
        a, b = np.array(a), np.array(b)
        return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-10))

    scored = []
    for chunk, doc in rows:
        if chunk.embedding:
            score = cosine_sim(query_embedding, chunk.embedding)
            scored.append((score, chunk, doc))

    scored.sort(key=lambda x: x[0], reverse=True)
    top = scored[: body.top_k]

    context = "\n\n".join(
        f"[{doc.original_name}, chunk {chunk.chunk_index}]\n{chunk.content}"
        for _, chunk, doc in top
    )

    # Generate answer
    resp = await llm.chat([
        {
            "role": "system",
            "content": "You are a document analysis assistant. Answer the user's question using only the provided document context. Cite document names.",
        },
        {
            "role": "user",
            "content": f"Context:\n{context}\n\nQuestion: {body.query}",
        },
    ])

    sources = [
        {"document": doc.original_name, "chunk": chunk.chunk_index, "score": round(score, 3)}
        for score, chunk, doc in top
    ]

    return DocumentQueryResponse(
        query=body.query,
        answer=resp["content"],
        sources=sources,
        tokens_used=resp["tokens_used"],
    )


@router.delete("/{document_id}", status_code=204)
async def delete_document(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Document).where(
            Document.id == str(document_id),
            Document.user_id == str(current_user.id),
        )
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    # Remove file from disk
    if os.path.exists(doc.file_path):
        os.remove(doc.file_path)
    await db.delete(doc)
