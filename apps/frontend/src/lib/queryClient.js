import { QueryClient } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime:          1000 * 60,     // 1 minute — data is fresh for 1 min
      retry:              1,             // retry failed requests once
      refetchOnWindowFocus: false,       // don't refetch on tab focus (enterprise app)
    },
    mutations: {
      retry: 0,
    },
  },
});

export default queryClient;
