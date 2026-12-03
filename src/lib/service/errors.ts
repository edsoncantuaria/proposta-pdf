export class AppError extends Error {
  constructor(public status: number, public code: string, message?: string) {
    super(message ?? code);
  }
}
export const notFound = () => new AppError(404, "not_found");
export const badRequest = (code: string, msg?: string) => new AppError(400, code, msg);
export const conflict = (code: string, msg?: string) => new AppError(409, code, msg);
