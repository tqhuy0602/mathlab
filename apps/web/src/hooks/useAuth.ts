import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Me } from '@mlab/schemas';
import { api, ApiClientError } from '../lib/api';

export const ME_QUERY_KEY = ['me'] as const;

export function useMe() {
  return useQuery<Me, ApiClientError>({
    queryKey: ME_QUERY_KEY,
    queryFn: () => api.getMe(),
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
    onSettled: () => {
      queryClient.removeQueries({ queryKey: ME_QUERY_KEY });
      queryClient.clear();
    },
  });
}
