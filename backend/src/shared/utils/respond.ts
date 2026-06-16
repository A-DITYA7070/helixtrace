/**
 * respond.ts — Standard success-envelope helper used by all controllers.
 */
import type { Response } from 'express';
import type { ApiResponse } from '../types/ApiResponse';
import { HTTP_STATUS } from '../constants/HTTP_STATUS';

export function sendSuccess<T>(res: Response, data: T, statusCode: number = HTTP_STATUS.OK): void {
  const body: ApiResponse<T> = { success: true, statusCode, data };
  res.status(statusCode).json(body);
}
