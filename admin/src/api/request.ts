import axios from 'axios';
import { isRecord, unwrapApiEnvelope } from '@kuaixietech/design-core';
import { SessionHttpError, isAdminRequest, type SessionRequest } from '@kuaixietech/auth-vue';
import { isBusinessAdminPath } from './business';

export function createAdminRequest(baseURL: string): SessionRequest {
  const client = axios.create({ baseURL, timeout: 20000, headers: { Accept: 'application/json' } });
  return async (req, token) => {
    const adminRequest = isAdminRequest(req.path) || isBusinessAdminPath(req.path);
    if (adminRequest && !token) throw new Error('ADMIN_SESSION_REQUIRED');
    try {
      const response = await client.request({
        method: req.method,
        url: req.path,
        params: req.query,
        data: req.body,
        headers: { ...req.headers, ...(adminRequest && token ? { Authorization: `Bearer ${token}` } : {}) },
      });
      return unwrapApiEnvelope(response.data);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401 || error.response?.status === 403) throw new SessionHttpError(error.response.status);
        const data: unknown = error.response?.data;
        const detail = isRecord(data) ? (data.detail ?? data.message ?? data.title) : undefined;
        const trace = isRecord(data) ? data.traceId : undefined;
        throw new Error(
          [
            error.response?.status ?? 'NETWORK',
            typeof detail === 'string' ? detail : error.message,
            typeof trace === 'string' ? `traceId: ${trace}` : '',
          ]
            .filter(Boolean)
            .join(' · '),
        );
      }
      throw error;
    }
  };
}
