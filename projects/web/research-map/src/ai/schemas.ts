import { z } from 'zod';

export const SourceRefSchema = z.object({
  fileId: z.string(),
  fileName: z.string(),
  locationLabel: z.string(),
  pageOrSlide: z.number().int().min(1),
  chunkId: z.string(),
});

export const ChartDatumSchema = z.object({
  label: z.string(),
  value: z.number(),
});

export const OnDemandFlagsSchema = z.object({
  needsDefinition: z.boolean().default(true),
  needsSummary: z.boolean().default(true),
  diagramCode: z.string().optional(),
  chartData: z.array(ChartDatumSchema).optional(),
  externalSearchQuery: z.string().optional(),
});

export const MindMapNodeSchema = z.object({
  id: z.string(),
  parentId: z.string().nullable(),
  topicTitle: z.string().min(1).max(120),
  subtopicAllocation: z.number().min(1).max(100).default(20),
  sourceRef: SourceRefSchema,
  onDemandFlags: OnDemandFlagsSchema,
});

export const MindMapResponseSchema = z.object({
  workspaceTitle: z.string().min(1).max(120),
  nodes: z.array(MindMapNodeSchema).min(1),
});

export const NodeStudyModuleSchema = z.object({
  definition: z.string().optional(),
  summary: z.string().optional(),
  diagramCode: z.string().optional(),
  recallQuestions: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
      })
    )
    .optional(),
});

export type ValidatedMindMapResponse = z.infer<typeof MindMapResponseSchema>;
export type ValidatedNodeModuleResponse = z.infer<typeof NodeStudyModuleSchema>;
