import net from 'node:net';
import type { Reservation } from '../src/shared/types.js';

export const DEFAULT_N8N_MCP_URL = 'https://nemo300.app.n8n.cloud/mcp-server/http';

interface JsonRpcResponse {
  jsonrpc?: string;
  id?: number | string;
  result?: {
    protocolVersion?: string;
    tools?: Array<{ name: string; description?: string }>;
    content?: Array<{ type?: string; text?: string }>;
    isError?: boolean;
  };
  error?: {
    code?: number;
    message?: string;
  };
}

function isBlockedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }

  if (net.isIP(lower)) {
    const parts = lower.split('.').map(Number);
    if (
      parts.length === 4 &&
      (parts[0] === 10 ||
        parts[0] === 127 ||
        parts[0] === 0 ||
        (parts[0] === 169 && parts[1] === 254) ||
        (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
        (parts[0] === 192 && parts[1] === 168))
    ) {
      return true;
    }
  }
  return false;
}

export function getConfiguredN8nMcpUrl(): string {
  const raw = process.env.N8N_MCP_URL?.trim() || DEFAULT_N8N_MCP_URL;
  const parsed = new URL(raw);
  if (parsed.protocol !== 'https:' || isBlockedHost(parsed.hostname)) {
    throw new Error('N8N_MCP_URL must use https:// with a public host.');
  }
  return parsed.toString();
}

function parseMcpBody(rawText: string, contentType: string | null): JsonRpcResponse {
  if (contentType && contentType.includes('text/event-stream')) {
    const dataLines = rawText
      .split(/\r?\n/)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trim())
      .filter(Boolean);

    for (let i = dataLines.length - 1; i >= 0; i--) {
      try {
        return JSON.parse(dataLines[i]) as JsonRpcResponse;
      } catch {
        // try earlier data line
      }
    }
  }
  return JSON.parse(rawText) as JsonRpcResponse;
}

async function callN8nMcpRpc(params: {
  mcpUrl: string;
  token: string;
  method: string;
  rpcParams?: Record<string, unknown>;
  id?: number;
  sessionId?: string | null;
}): Promise<{ payload: JsonRpcResponse; sessionId: string | null }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    Authorization: `Bearer ${params.token}`,
  };
  if (params.sessionId) {
    headers['mcp-session-id'] = params.sessionId;
  }

  const response = await fetch(params.mcpUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: params.id ?? 1,
      method: params.method,
      params: params.rpcParams ?? {},
    }),
  });

  const nextSessionId = response.headers.get('mcp-session-id') || params.sessionId || null;
  const rawText = await response.text();

  if (!response.ok) {
    throw new Error(`n8n MCP returned HTTP ${response.status}: ${rawText.slice(0, 200)}`);
  }

  const payload = parseMcpBody(rawText, response.headers.get('content-type'));
  if (payload.error) {
    throw new Error(payload.error.message || 'n8n MCP JSON-RPC error');
  }

  return { payload, sessionId: nextSessionId };
}

export async function testN8nMcpConnection(): Promise<{
  connected: boolean;
  mcpUrl: string;
  tokenConfigured: boolean;
  tools: Array<{ name: string; description?: string }>;
  workflowsText?: string;
  error?: string;
}> {
  let mcpUrl = DEFAULT_N8N_MCP_URL;
  try {
    mcpUrl = getConfiguredN8nMcpUrl();
  } catch (err) {
    return {
      connected: false,
      mcpUrl,
      tokenConfigured: false,
      tools: [],
      error: err instanceof Error ? err.message : 'Invalid N8N_MCP_URL',
    };
  }

  const token = process.env.N8N_MCP_ACCESS_TOKEN?.trim();
  if (!token) {
    return {
      connected: false,
      mcpUrl,
      tokenConfigured: false,
      tools: [],
      error:
        'N8N_MCP_ACCESS_TOKEN is not configured in Settings -> Secrets. Add your n8n MCP access token to connect.',
    };
  }

  try {
    const init = await callN8nMcpRpc({
      mcpUrl,
      token,
      method: 'initialize',
      id: 1,
      rpcParams: {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: 'nile-pavilion-cairo', version: '1.0.0' },
      },
    });

    const listRes = await callN8nMcpRpc({
      mcpUrl,
      token,
      method: 'tools/list',
      id: 2,
      sessionId: init.sessionId,
    });

    const tools = listRes.payload.result?.tools || [];
    let workflowsText: string | undefined;

    if (tools.some((t) => t.name === 'search_workflows')) {
      const searchRes = await callN8nMcpRpc({
        mcpUrl,
        token,
        method: 'tools/call',
        id: 3,
        sessionId: init.sessionId,
        rpcParams: {
          name: 'search_workflows',
          arguments: { limit: 20 },
        },
      });
      workflowsText = searchRes.payload.result?.content
        ?.map((c) => c.text)
        .filter(Boolean)
        .join('\n');
    }

    return {
      connected: true,
      mcpUrl,
      tokenConfigured: true,
      tools,
      workflowsText,
    };
  } catch (err) {
    return {
      connected: false,
      mcpUrl,
      tokenConfigured: true,
      tools: [],
      error: err instanceof Error ? err.message : 'Unable to reach n8n MCP server.',
    };
  }
}

export async function triggerN8nReservationWorkflow(params: {
  reservation: Reservation;
  adminNotificationEmail: string;
  icsContent: string;
}): Promise<{
  ok: boolean;
  provider: 'n8n_mcp' | 'n8n_webhook' | 'preview_log';
  status: 'sent' | 'logged_preview' | 'failed';
  detail: string;
}> {
  const { reservation, adminNotificationEmail, icsContent } = params;
  const workflowPayload = {
    bookingRef: reservation.bookingRef,
    guestName: reservation.guestName,
    guestEmail: reservation.guestEmail,
    adminNotificationEmail,
    productId: reservation.productId,
    productName: reservation.productName,
    productCategory: reservation.productCategory,
    checkIn: reservation.checkIn,
    checkOut: reservation.checkOut,
    timeSlot: reservation.timeSlot,
    guestsCount: reservation.guestsCount,
    units: reservation.units,
    subtotalUsd: reservation.subtotalUsd,
    taxUsd: reservation.taxUsd,
    totalUsd: reservation.totalUsd,
    specialRequests: reservation.specialRequests,
    icsContent,
  };

  const token = process.env.N8N_MCP_ACCESS_TOKEN?.trim();
  const workflowId = process.env.N8N_WORKFLOW_ID?.trim();
  const webhookUrl = process.env.N8N_WEBHOOK_URL?.trim();

  // 1. Primary path: Execute workflow through n8n MCP Server (https://nemo300.app.n8n.cloud/mcp-server/http)
  if (token) {
    try {
      const mcpUrl = getConfiguredN8nMcpUrl();
      const init = await callN8nMcpRpc({
        mcpUrl,
        token,
        method: 'initialize',
        id: 1,
        rpcParams: {
          protocolVersion: '2024-11-05',
          capabilities: {},
          clientInfo: { name: 'nile-pavilion-cairo', version: '1.0.0' },
        },
      });

      let targetWorkflowId = workflowId;
      if (!targetWorkflowId) {
        // Discover matching reservation confirmation workflow via MCP search_workflows
        const searchRes = await callN8nMcpRpc({
          mcpUrl,
          token,
          method: 'tools/call',
          id: 2,
          sessionId: init.sessionId,
          rpcParams: {
            name: 'search_workflows',
            arguments: { query: 'Reservation', limit: 10 },
          },
        });
        const text =
          searchRes.payload.result?.content
            ?.map((c) => c.text)
            .filter(Boolean)
            .join('\n') || '';
        const idMatch = text.match(/"id"\s*:\s*"([a-zA-Z0-9_-]+)"/);
        if (idMatch?.[1]) {
          targetWorkflowId = idMatch[1];
        }
      }

      if (targetWorkflowId) {
        const execRes = await callN8nMcpRpc({
          mcpUrl,
          token,
          method: 'tools/call',
          id: 3,
          sessionId: init.sessionId,
          rpcParams: {
            name: 'execute_workflow',
            arguments: {
              workflowId: targetWorkflowId,
              inputs: {
                type: 'payload',
                payload: workflowPayload,
              },
            },
          },
        });

        if (execRes.payload.result?.isError) {
          throw new Error('n8n workflow execution returned an error.');
        }

        return {
          ok: true,
          provider: 'n8n_mcp',
          status: 'sent',
          detail: `Executed n8n MCP workflow ${targetWorkflowId} for ${reservation.guestEmail} and admin ${adminNotificationEmail}.`,
        };
      }
    } catch (err) {
      return {
        ok: false,
        provider: 'n8n_mcp',
        status: 'failed',
        detail: err instanceof Error ? err.message : 'n8n MCP workflow execution failed.',
      };
    }
  }

  // 2. Optional direct webhook URL fallback if configured in Secrets
  if (webhookUrl) {
    try {
      const parsedWebhook = new URL(webhookUrl);
      if (parsedWebhook.protocol !== 'https:' || isBlockedHost(parsedWebhook.hostname)) {
        throw new Error('Invalid N8N_WEBHOOK_URL');
      }
      const res = await fetch(parsedWebhook.toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workflowPayload),
      });
      if (!res.ok) {
        throw new Error(`Webhook HTTP ${res.status}`);
      }
      return {
        ok: true,
        provider: 'n8n_webhook',
        status: 'sent',
        detail: `Triggered n8n reservation webhook for ${reservation.guestEmail} and ${adminNotificationEmail}.`,
      };
    } catch (err) {
      return {
        ok: false,
        provider: 'n8n_webhook',
        status: 'failed',
        detail: err instanceof Error ? err.message : 'n8n webhook trigger failed.',
      };
    }
  }

  // 3. Safe preview log fallback when N8N_MCP_ACCESS_TOKEN is not yet configured
  return {
    ok: true,
    provider: 'preview_log',
    status: 'logged_preview',
    detail: `Ready for n8n MCP (${DEFAULT_N8N_MCP_URL}). Add N8N_MCP_ACCESS_TOKEN in Settings -> Secrets to deliver live emails.`,
  };
}
