import { MCP_DELAY } from '../config';
import { activityLog, shortArgs, type McpServer } from './activityLog';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Demo switch: when on, every mock MCP call fails (to show error states). */
export const faults = { outage: false };

export function randomDelay(scale = 1) {
  return Math.round((MCP_DELAY.min + Math.random() * (MCP_DELAY.max - MCP_DELAY.min)) * scale);
}

/**
 * Wraps a mock MCP tool: logs the call to the Agent activity panel, waits a
 * realistic latency, runs the mock and logs a short result summary.
 */
export async function mcpCall<T>(
  server: McpServer,
  tool: string,
  args: Record<string, unknown>,
  run: () => T,
  summarize: (result: T) => string,
  delayScale = 1,
): Promise<T> {
  const id = activityLog.start(server, tool, shortArgs(args));
  await sleep(randomDelay(delayScale));
  try {
    if (faults.outage) throw new Error('timeout: Swiggy MCP did not respond (simulated outage)');
    const result = run();
    activityLog.finish(id, summarize(result));
    return result;
  } catch (err) {
    activityLog.finish(id, err instanceof Error ? err.message : 'error', false);
    throw err;
  }
}
