// Standard success response envelope used across all API endpoints
export interface ApiResponse<T = unknown> {
  success: true;
  statusCode: number;
  data: T;
}
