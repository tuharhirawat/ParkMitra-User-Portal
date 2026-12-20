import { keepPreviousData, useQuery } from "@tanstack/react-query";
import api from "@/services/api";
import { BOOKINGS_PAGE_DATA_SIZE } from "@/constants/bookingConstants";
import { BookingTab } from "@/constants/statuses";
import type { MyBookingsApiResponse, MyBookingsTabState } from "@/types/booking";

export function isInvalidDateRange(dateFrom: string, dateTo: string): boolean {
  return Boolean(dateFrom && dateTo && dateFrom > dateTo);
}

export function useMyBookings(
  tab: BookingTab,
  state: MyBookingsTabState,
  enabled: boolean,
) {
  const invalidDateRange = isInvalidDateRange(state.dateFrom, state.dateTo);
  const trimmedSearch = state.search.trim();

  const params: Record<string, string | number> = {
    tab,
    sortBy: state.sortBy,
    sortOrder: state.sortOrder,
    page: state.page,
    pageSize: BOOKINGS_PAGE_DATA_SIZE,
  };

  if (tab === BookingTab.history) {
    params.historyFilter = state.historyFilter;
    params.refund = state.refund;
  }

  if (trimmedSearch) {
    params.search = trimmedSearch;
  }

  if (state.vehicleType) {
    params.vehicleType = state.vehicleType;
  }

  if (!invalidDateRange) {
    if (state.dateFrom) params.dateFrom = state.dateFrom;
    if (state.dateTo) params.dateTo = state.dateTo;
  }

  return useQuery({
    queryKey: ["my-bookings", params],
    queryFn: async () => {
      const { data } = await api.get<MyBookingsApiResponse>(
        "/Booking/GetMyBookings",
        { params },
      );

      const pageSize = data.pageSize || BOOKINGS_PAGE_DATA_SIZE;
      const totalCount = data.totalCount ?? 0;
      const totalPages = data.totalPages ?? Math.max(1, Math.ceil(totalCount / pageSize));

      return {
        items: (data.items || []).map((booking) => ({
          ...booking,
          computedStatus: String(booking.computedStatus).trim().toLowerCase(),
        })),
        totalCount,
        page: data.page ?? state.page,
        pageSize,
        totalPages,
      };
    },
    enabled,
    placeholderData: keepPreviousData,
  });
}
