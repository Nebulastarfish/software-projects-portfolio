import type { MindMapWorkspace } from '../types/mindmap';

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportAsJson(workspace: MindMapWorkspace): void {
  triggerDownload(
    `${workspace.title.replace(/\s+/g, '_')}.json`,
    JSON.stringify(workspace, null, 2),
    'application/json'
  );
}

export function exportAsMarkdown(workspace: MindMapWorkspace): void {
  const byParent = new Map<string | null, typeof workspace.nodes>();
  for (const n of workspace.nodes) {
    const list = byParent.get(n.parentId) ?? [];
    list.push(n);
    byParent.set(n.parentId, list);
  }

  const lines: string[] = [`# ${workspace.title}\n`];
  const walk = (parentId: string | null, depth: number) => {
    const children = byParent.get(parentId) ?? [];
    for (const node of children) {
      const heading = '#'.repeat(Math.min(depth + 2, 6));
      lines.push(`${heading} ${node.topicTitle}`);
      lines.push(`- **Source:** ${node.sourceRef.fileName} (${node.sourceRef.locationLabel})`);
      if (node.cachedModules?.definition) {
        lines.push(`- **Definition:** ${node.cachedModules.definition}`);
      }
      if (node.cachedModules?.summary) {
        lines.push(`- **Summary:** ${node.cachedModules.summary}`);
      }
      if (node.cachedModules?.userNotes) {
        lines.push(`- **Notes:** ${node.cachedModules.userNotes}`);
      }
      lines.push('');
      walk(node.id, depth + 1);
    }
  };

  walk(null, 0);
  triggerDownload(
    `${workspace.title.replace(/\s+/g, '_')}.md`,
    lines.join('\n'),
    'text/markdown'
  );
}

export function exportAsAnkiTsv(workspace: MindMapWorkspace): void {
  const rows: string[] = [];
  for (const n of workspace.nodes) {
    const front = `${n.topicTitle} (${n.sourceRef.fileName} - ${n.sourceRef.locationLabel})`;
    const back =
      n.cachedModules?.definition ||
      n.cachedModules?.summary ||
      n.cachedModules?.userNotes ||
      `Review ${n.sourceRef.locationLabel}`;
    rows.push(`${front.replace(/\t|\n/g, ' ')}\t${back.replace(/\t|\n/g, ' ')}`);

    for (const qa of n.cachedModules?.recallQuestions ?? []) {
      rows.push(`${qa.question.replace(/\t|\n/g, ' ')}\t${qa.answer.replace(/\t|\n/g, ' ')}`);
    }
  }

  triggerDownload(
    `${workspace.title.replace(/\s+/g, '_')}_anki.tsv`,
    rows.join('\n'),
    'text/tab-separated-values'
  );
}
