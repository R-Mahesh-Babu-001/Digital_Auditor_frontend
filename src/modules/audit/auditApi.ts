import { apiFetch } from '../auth/authApi';
import type { AuditStartRequest, AuditStartResponse, AuditStatusResponse } from './types';

async function parseError(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json();
    if (data?.detail) return String(data.detail);
  } catch {
    // Fallback
  }
  return fallback;
}

export async function startAuditRun(request: AuditStartRequest): Promise<AuditStartResponse> {
  const response = await apiFetch('/api/audit/runs/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!response.ok) {
    throw new Error(await parseError(response, `Failed to start audit (${response.status})`));
  }
  return response.json();
}

export async function getAuditRunStatus(auditId: string): Promise<AuditStatusResponse> {
  const response = await apiFetch(`/api/audit/runs/${encodeURIComponent(auditId)}/status`);
  if (!response.ok) {
    throw new Error(await parseError(response, `Failed to fetch audit status (${response.status})`));
  }
  return response.json();
}

export async function cancelAuditRun(auditId: string): Promise<AuditStatusResponse> {
  const response = await apiFetch(`/api/audit/runs/${encodeURIComponent(auditId)}/cancel`, {
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error(await parseError(response, `Failed to cancel audit (${response.status})`));
  }
  return response.json();
}
