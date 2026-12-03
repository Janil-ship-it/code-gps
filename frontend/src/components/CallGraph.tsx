import { useMemo } from "react";
import {
    ReactFlow,
    Background,
    Controls,
    MarkerType,
    type Node,
    type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

interface CodeChunk {
    id: string;
    file_path: string;
    function_name: string;
    code: string;
    calls: string[];
}

interface CallGraphProps {
    matches: CodeChunk[];
    onSelectNode?: (functionName: string) => void;
}

export function CallGraph({ matches, onSelectNode }: CallGraphProps) {
    // Convert your CodeChunk[] adjacency list into React Flow Nodes & Edges
    const { nodes, edges } = useMemo(() => {
        const generatedNodes: Node[] = matches.map((chunk, index) => ({
            id: chunk.function_name,
            // Arrange nodes in a clean 2-column grid
            position: {
                x: (index % 2) * 280 + 40,
                y: Math.floor(index / 2) * 130 + 30,
            },
            data: {
                label: (
                    <div className="text-left">
                        <div className="font-mono text-xs font-bold text-emerald-400">
                            {chunk.function_name}()
                        </div>
                        <div className="font-mono text-[10px] text-zinc-400 mt-0.5">
                            {chunk.file_path}
                        </div>
                    </div>
                ),
            },
            style: {
                background: "#18181b",
                border: "1px solid #27272a",
                borderRadius: "10px",
                padding: "10px 14px",
                width: 220,
            },
        }));

        // Build directed edges for every `calls` link between matched nodes
        const knownNames = new Set(matches.map((m) => m.function_name));
        const generatedEdges: Edge[] = [];

        matches.forEach((chunk) => {
            chunk.calls.forEach((targetFn) => {
                if (knownNames.has(targetFn)) {
                    generatedEdges.push({
                        id: `${chunk.function_name}->${targetFn}`,
                        source: chunk.function_name,
                        target: targetFn,
                        animated: true,
                        style: { stroke: "#10b981", strokeWidth: 2 },
                        markerEnd: {
                            type: MarkerType.ArrowClosed,
                            color: "#10b981",
                        },
                    });
                }
            });
        });

        return { nodes: generatedNodes, edges: generatedEdges };
    }, [matches]);

    if (matches.length === 0) return null;

    return (
        <div className="h-72 w-full rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden mb-6">
            <div className="px-4 py-2 border-b border-zinc-800 bg-zinc-900/80 flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                    Live Call Graph (Click a node to jump to code)
                </span>
                <span className="text-xs text-emerald-400 font-mono">
                    {nodes.length} nodes · {edges.length} edges
                </span>
            </div>

            <ReactFlow
                nodes={nodes}
                edges={edges}
                fitView
                onNodeClick={(_, node) => onSelectNode?.(node.id)}
            >
                <Background color="#27272a" gap={16} />
                <Controls showInteractive={false} />
            </ReactFlow>
        </div>
    );
}