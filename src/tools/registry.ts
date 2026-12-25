import type { ToolDefinition } from '../types/tool';
import { rittaiTool } from './rittai';

/**
 * Add new tools here after creating a folder under src/tools/<tool-name>/
 * exporting a ToolDefinition object.
 */
export const TOOL_REGISTRY: ToolDefinition[] = [
  rittaiTool,
];

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOL_REGISTRY.find((tool) => tool.id === id);
}
