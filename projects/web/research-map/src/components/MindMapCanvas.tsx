import { useMemo } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  Handle,
  Position,
} from '@xyflow/react';
import type { MindMapNodeItem } from '../types/mindmap';

interface MindMapCanvasProps {
  nodes: MindMapNodeItem[];
  selectedNodeId: string | null;
  searchQuery?: string;
  onSelectNode: (nodeId: string) => void;
}

type TopicNodeData = {
  item: MindMapNodeItem;
  isSelected: boolean;
  isMatch: boolean;
};

function TopicNode({ data }: NodeProps<Node<TopicNodeData>>) {
  const { item, isSelected, isMatch } = data;
  return (
    <div
      className={`min-w-[200px] max-w-[250px] rounded-xl border px-3.5 py-2.5 shadow-lg transition-all ${
        isSelected
          ? 'border-indigo-400 bg-indigo-950/90 ring-2 ring-indigo-500/50'
          : isMatch
            ? 'border-amber-400 bg-amber-950/70 ring-2 ring-amber-400/40'
            : 'border-slate-700 bg-slate-900/95 hover:border-slate-500'
      }`}
    >
      <Handle type="target" position={Position.Left} className="!bg-indigo-400" />
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
        <span className="truncate font-mono text-indigo-300">{item.sourceRef.locationLabel}</span>
        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
          {item.subtopicAllocation}%
        </span>
      </div>
      <div className="mt-1 text-sm font-semibold leading-snug text-slate-100">
        {item.topicTitle}
      </div>
      <div className="mt-1 truncate text-[11px] text-slate-400">{item.sourceRef.fileName}</div>
      <Handle type="source" position={Position.Right} className="!bg-indigo-400" />
    </div>
  );
}

const nodeTypes = { topic: TopicNode };

/** Computes a clean left-to-right hierarchical tree layout locally. */
function layoutTree(
  items: MindMapNodeItem[],
  selectedId: string | null,
  searchQuery = ''
): {
  rfNodes: Node<TopicNodeData>[];
  rfEdges: Edge[];
} {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isNodeMatch = (item: MindMapNodeItem) =>
    Boolean(normalizedQuery) &&
    (item.topicTitle.toLowerCase().includes(normalizedQuery) ||
      item.sourceRef.fileName.toLowerCase().includes(normalizedQuery));
  const childrenMap = new Map<string | null, MindMapNodeItem[]>();
  for (const item of items) {
    const list = childrenMap.get(item.parentId) ?? [];
    list.push(item);
    childrenMap.set(item.parentId, list);
  }

  const rfNodes: Node<TopicNodeData>[] = [];
  const rfEdges: Edge[] = [];
  let rowCounter = 0;

  const walk = (parentId: string | null, depth: number) => {
    const children = childrenMap.get(parentId) ?? [];
    for (const child of children) {
      const subChildren = childrenMap.get(child.id) ?? [];
      const startRow = rowCounter;
      if (subChildren.length === 0) {
        rowCounter += 1;
      } else {
        walk(child.id, depth + 1);
      }
      const endRow = Math.max(startRow, rowCounter - 1);
      const yCenter = ((startRow + endRow) / 2) * 125;

      rfNodes.push({
        id: child.id,
        type: 'topic',
        position: { x: depth * 300, y: yCenter },
        data: { item: child, isSelected: child.id === selectedId, isMatch: isNodeMatch(child) },
      });

      if (child.parentId) {
        rfEdges.push({
          id: `e_${child.parentId}_${child.id}`,
          source: child.parentId,
          target: child.id,
          animated: child.id === selectedId,
          style: { stroke: child.id === selectedId ? '#818cf8' : '#475569', strokeWidth: 2 },
        });
      }
    }
  };

  walk(null, 0);

  // Fallback if AI returned nodes without a null parentId root
  if (rfNodes.length === 0 && items.length > 0) {
    items.forEach((item, idx) => {
      rfNodes.push({
        id: item.id,
        type: 'topic',
        position: { x: idx === 0 ? 0 : 300, y: idx * 120 },
        data: { item, isSelected: item.id === selectedId, isMatch: isNodeMatch(item) },
      });
    });
  }

  return { rfNodes, rfEdges };
}

export function MindMapCanvas({
  nodes,
  selectedNodeId,
  searchQuery = '',
  onSelectNode,
}: MindMapCanvasProps) {
  const { rfNodes, rfEdges } = useMemo(
    () => layoutTree(nodes, selectedNodeId, searchQuery),
    [nodes, selectedNodeId, searchQuery]
  );

  if (nodes.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-center text-slate-400">
        <div className="max-w-md space-y-2 p-6">
          <p className="text-base font-medium text-slate-200">No Mind Map Yet</p>
          <p className="text-sm">
            Upload a PDF, PPTX, DOCX, or lecture photo on the left. All parsing & OCR run locally;
            click <span className="text-indigo-300">Generate Mind Map</span> to structure your
            topics.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => onSelectNode(node.id)}
        fitView
        colorMode="dark"
      >
        <Background color="#1e293b" gap={20} />
        <Controls />
        <MiniMap nodeColor="#4f46e5" maskColor="rgba(15, 23, 42, 0.7)" />
      </ReactFlow>
    </div>
  );
}
