from sentence_transformers import SentenceTransformer
import numpy as np


class HybridRetriever:
    def __init__(self, model_name: str="all-MiniLM-L6-v2"):
        self.model = SentenceTransformer(model_name)
        self.chunks = []
        self.embeddings = []  
        self.chunk_by_name = {} 

    def _embed_text(self, text: str) -> np.ndarray:
        vector = self.model.encode(text,convert_to_numpy=True)
        return vector.astype(np.float32)
    
    def index_chunks(self, chunks: list[dict]):
        self.chunks = chunks
        self.embeddings = []
        self.chunk_by_name = {c["function_name"]: c for c in chunks}

        for chunk in chunks:
            text_to_embed = f"File: {chunk['file_path']}\nFunction: {chunk['function_name']}\n{chunk['code']}"
            vector = self._embed_text(text_to_embed)
            self.embeddings.append(vector)

    def _cosine_similarity(self, vec_a: np.ndarray, vec_b: np.ndarray) -> float:
        dot_product = np.dot(vec_a, vec_b)
        norms = np.linalg.norm(vec_a) * np.linalg.norm(vec_b)
        return float(dot_product / (norms + 1e-8))

    def search(self, question: str, top_k: int = 2) -> list[dict]:
        query_vec = self._embed_text(question)

        scored = []
        for chunk, emb in zip(self.chunks, self.embeddings):
            score = self._cosine_similarity(query_vec, emb)
            scored.append((score, chunk))

        scored.sort(key=lambda item: item[0], reverse=True)
        top_matches = [chunk for _, chunk in scored[:top_k]]

        results = []
        seen_ids = set()

        for match in top_matches:
            if match["id"] not in seen_ids:
                results.append(match)
                seen_ids.add(match["id"])

            for called_name in match["calls"]:
                neighbor = self.chunk_by_name.get(called_name)
                if neighbor and neighbor["id"] not in seen_ids:
                    results.append(neighbor)
                    seen_ids.add(neighbor["id"])

        return results