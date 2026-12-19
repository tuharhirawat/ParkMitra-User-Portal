import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/services/api";
import type { Paginated } from "@/types/pagination";
import type {
  HostPayoutAccount,
  HostPayoutSettlement,
  HostPayoutSettlementItem,
  HostPayoutSummary,
  UpsertHostPayoutAccountRequest,
} from "@/types/hostPayout";

type PagedPayout<T> = Omit<Paginated<T>, "totalPages">;

export const useHostPayoutAccount = (enabled = true) =>
  useQuery({
    queryKey: ["host-payout", "account"],
    queryFn: async () => {
      const { data } = await api.get<HostPayoutAccount>("/HostPayout/Account/Details");
      return data;
    },
    enabled,
    staleTime: 60_000,
    retry: 1,
  });

export const useSaveHostPayoutAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpsertHostPayoutAccountRequest) => {
      const { data } = await api.put<HostPayoutAccount>("/HostPayout/Account", payload);
      return data;
    },
    onSuccess: (updatedAccount) => {
      queryClient.setQueryData(["host-payout", "account"], updatedAccount);
      queryClient.invalidateQueries({ queryKey: ["host-payout", "account"] });
      queryClient.invalidateQueries({ queryKey: ["host-payout", "summary"] });
    },
  });
};

export const useHostPayoutSummary = (enabled = true) =>
  useQuery({
    queryKey: ["host-payout", "summary"],
    queryFn: async () => {
      const { data } = await api.get<HostPayoutSummary>("/HostPayout/Summary");
      return data;
    },
    enabled,
    staleTime: 60_000,
    retry: 1,
  });

export const useHostSettlements = (page: number, enabled = true) =>
  useQuery({
    queryKey: ["host-payout", "settlements", page],
    queryFn: async () => {
      const { data } = await api.get<PagedPayout<HostPayoutSettlement>>(
        "/HostPayout/Settlements",
        { params: { page } },
      );
      return data;
    },
    enabled,
    staleTime: 60_000,
    retry: 1,
  });

export const useHostSettlementItems = (
  id: string | null,
  page: number,
  enabled = true,
) =>
  useQuery({
    queryKey: ["host-payout", "settlement-items", id, page],
    queryFn: async () => {
      const { data } = await api.get<PagedPayout<HostPayoutSettlementItem>>(
        `/HostPayout/Settlements/${encodeURIComponent(id!)}/Items`,
        { params: { page } },
      );
      return data;
    },
    enabled: Boolean(id) && enabled,
    staleTime: 60_000,
    retry: 1,
  });
