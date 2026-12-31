import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient, useAuthStore } from '../store/authStore';

/**
 * Event-driven real-time sync with Laravel Reverb (Pusher protocol over WebSocket).
 * Zero blind HTTP polling pings: only invalidates React Query caches when the central
 * Laravel backend explicitly broadcasts an event (e.g., `social.subscription.updated`).
 *
 * Activated automatically when `EXPO_PUBLIC_REVERB_WS_URL` is configured (e.g.
 * `wss://app.zyvoerp.com/app/<REVERB_APP_KEY>`). If not configured, remains a zero-cost no-op.
 */
export function useSocialRealtimeSync() {
  const queryClient = useQueryClient();
  const { token, user } = useAuthStore();
  const companyId = user?.company_id ?? null;
  const wsRef = useRef<WebSocket | null>(null);
  const lastInvalidationAt = useRef<number>(0);

  useEffect(() => {
    const wsUrl = (process.env.EXPO_PUBLIC_REVERB_WS_URL ?? '').trim();
    if (!wsUrl || !token || !companyId || typeof WebSocket === 'undefined') {
      return;
    }

    let closedByCleanup = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let backoffMs = 3000;

    const handleServerEvent = (eventName: string) => {
      const now = Date.now();
      // Cooldown guard prevents rapid bursts from hammering the server
      if (now - lastInvalidationAt.current < 2500) {
        return;
      }
      lastInvalidationAt.current = now;

      if (eventName === 'social.subscription.updated' || eventName === '.social.subscription.updated') {
        void queryClient.invalidateQueries({ queryKey: ['social-daily-subscription'] });
        void queryClient.invalidateQueries({ queryKey: ['social-dashboard'] });
      }
    };

    const connect = () => {
      if (closedByCleanup || AppState.currentState !== 'active') {
        return;
      }

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          backoffMs = 3000;
        };

        ws.onmessage = async (event) => {
          try {
            const payload = JSON.parse(String(event.data ?? '{}')) as {
              event?: string;
              data?: string | Record<string, unknown>;
            };

            if (payload.event === 'pusher:connection_established') {
              const parsedData =
                typeof payload.data === 'string' ? JSON.parse(payload.data) : payload.data;
              const socketId = typeof parsedData?.socket_id === 'string' ? parsedData.socket_id : null;
              if (!socketId) return;

              const channelName = `private-Company.${companyId}`;
              const authRes = await fetch(`${apiClient.baseUrl}/broadcasting/auth`, {
                method: 'POST',
                headers: {
                  Accept: 'application/json',
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  socket_id: socketId,
                  channel_name: channelName,
                }),
              });

              if (!authRes.ok || ws.readyState !== WebSocket.OPEN) {
                return;
              }
              const authJson = (await authRes.json()) as { auth?: string };
              if (authJson.auth) {
                ws.send(
                  JSON.stringify({
                    event: 'pusher:subscribe',
                    data: {
                      channel: channelName,
                      auth: authJson.auth,
                    },
                  })
                );
              }
              return;
            }

            if (payload.event === 'pusher:ping') {
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
              }
              return;
            }

            if (typeof payload.event === 'string' && payload.event.includes('social.subscription.updated')) {
              handleServerEvent(payload.event);
            }
          } catch {
            // Ignore malformed socket frames silently
          }
        };

        ws.onclose = () => {
          wsRef.current = null;
          if (!closedByCleanup && AppState.currentState === 'active') {
            reconnectTimer = setTimeout(connect, backoffMs);
            backoffMs = Math.min(backoffMs * 2, 30000);
          }
        };

        ws.onerror = () => {
          try {
            ws.close();
          } catch {
            // ignore
          }
        };
      } catch {
        // Ignore connection errors when Reverb is unavailable
      }
    };

    connect();

    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active' && !wsRef.current) {
        connect();
      } else if (nextState !== 'active' && wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
    });

    return () => {
      closedByCleanup = true;
      sub.remove();
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
    };
  }, [companyId, queryClient, token]);
}
