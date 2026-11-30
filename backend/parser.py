import ast
from pathlib import Path

class CodeParser:
    def __init__(self, repo_path: str):
        self.repo_path = Path(repo_path)
        self.chunks = []

    def parse_repo(self):
        for file_path in self.repo_path.rglob("*.py"):
            if "venv" in file_path.parts or ".git" in file_path.parts:
                continue
            self._parse_file(file_path)
        return self.chunks
    
    def _parse_file(self,file_path: Path):
        codebase= file_path.read_text(encoding="utf-8")
        tree=ast.parse(codebase)
        for node in ast.walk(tree):
            if isinstance(node,ast.FunctionDef):
                chunk = self._build_chunk(node,file_path,codebase)
                self.chunks.append(chunk)

    def _build_chunk(self,func_node:ast.FunctionDef,file_path: Path,codebase: str):
        func_code=ast.get_source_segment(codebase,func_node) or ""

        called_funs=[]
        for child in ast.walk(func_node):
            if isinstance(child,ast.Call):
                if isinstance(child.func,ast.Name):
                    called_funs.append(child.func.id)
                elif isinstance(child.func,ast.Attribute):
                    called_funs.append(child.func.attr)

        relative_path=str(file_path.relative_to(self.repo_path))

        return {
            "id":f"{relative_path}::{func_node.name}",
            "file_path":relative_path,
            "function_name":func_node.name,
            "code":func_code,
            "calls":list(set(called_funs))
        }

    def _link_graph(self):
        known_functions = {chunk["function_name"] for chunk in self.chunks}

        for chunk in self.chunks:
            chunk["calls"] =[fn for fn in chunk["calls"] if fn in known_functions and fn != chunk["function_name"]]