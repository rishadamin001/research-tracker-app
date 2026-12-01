export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export const unavailable = () => new ApiError(503, 'STORAGE_UNAVAILABLE', 'Private storage needs attention.');
export const missing = () => new ApiError(404, 'NOT_FOUND', 'Record unavailable.');
