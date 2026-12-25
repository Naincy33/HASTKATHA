import os
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parents[1]
VECTORSTORE_PATH = PROJECT_ROOT / "rag" / "vectorstore"

_embedding_model: Any = None
_collection: Any = None


def _load_components():
    """Load the embedding model and Chroma collection only when RAG is requested."""
    global _embedding_model, _collection

    if _embedding_model is not None and _collection is not None:
        return _embedding_model, _collection

    try:
        import chromadb
        from sentence_transformers import SentenceTransformer
    except ImportError as exc:
        raise RuntimeError(
            "RAG dependencies are unavailable. Install chromadb and sentence-transformers."
        ) from exc

    if not VECTORSTORE_PATH.exists():
        raise RuntimeError(
            f"HASTKATHA vector store was not found at {VECTORSTORE_PATH}."
        )

    client = chromadb.PersistentClient(path=str(VECTORSTORE_PATH))
    try:
        collection = client.get_collection(name="hastkatha_crafts")
    except Exception as exc:
        raise RuntimeError(
            "The HASTKATHA craft collection is missing from the vector store."
        ) from exc

    model = SentenceTransformer("all-MiniLM-L6-v2")
    _embedding_model = model
    _collection = collection
    return _embedding_model, _collection


def retrieve_crafts(query: str, top_k: int = 5):
    if not query or not query.strip():
        return []

    embedding_model, collection = _load_components()
    query_embedding = embedding_model.encode([query])[0]

    results = collection.query(
        query_embeddings=[query_embedding.tolist()],
        n_results=top_k,
    )

    documents = results.get("documents", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]
    distances = results.get("distances", [[]])[0]

    return [
        {
            "document": document,
            "metadata": metadata or {},
            "distance": distance,
        }
        for document, metadata, distance in zip(
            documents, metadatas, distances
        )
    ]


if __name__ == "__main__":
    sample_query = "Tell me about traditional handicrafts from Uttar Pradesh"
    for result in retrieve_crafts(sample_query, top_k=5):
        print(result)
