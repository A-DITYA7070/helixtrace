// Pagination query parameters for list endpoints
export interface Pagination {
  page: number;
  limit: number;
  offset?: number;
}
