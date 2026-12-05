import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Me } from '@mlab/schemas';
import { toast } from '../components/ToastProvider';
import { api, ApiClientError } from '../lib/api';

export const ME_QUERY_KEY = ['me'] as const;

export const SESSIONS_QUERY_KEY = ['auth-sessions'] as const;

export function useMe() {
  return useQuery<Me | null, ApiClientError>({
    queryKey: ME_QUERY_KEY,
    queryFn: async ({ signal }) => {
      try {
        return await api.getMe(signal);
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) return null;
        throw err;
      }
    },
    refetchOnWindowFocus: 'always',
    retry: (failureCount, error) => {
      if (error.status === 401 || error.status === 403) return false;
      return failureCount < 1;
    },
    staleTime: 60_000,
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.logout(),
    onSuccess: async () => {
      await queryClient.cancelQueries();
      queryClient.setQueryData(ME_QUERY_KEY, null);
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== ME_QUERY_KEY[0] });
    },
    onError: (error) => {
      toast({
        title: 'Không thể đăng xuất',
        description: error instanceof ApiClientError ? error.message : 'Vui lòng thử lại.',
        variant: 'bad',
      });
    },
  });
}
