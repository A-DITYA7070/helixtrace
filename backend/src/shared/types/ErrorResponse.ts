// Standard failure response envelope — never include stack traces or internal details
export interface ErrorResponse {
  success: false;
  statusCode: number;
  error: {
    code: string;
    message: string;
    correlationId: string;
  };
}
