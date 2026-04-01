import { Request, Response, NextFunction } from 'express';

export type AsyncRequestHandler<TReq extends Request = Request> = (
  req: TReq,
  res: Response,
  next: NextFunction
) => Promise<void | Response>;

export function asyncHandler<TReq extends Request = Request>(fn: AsyncRequestHandler<TReq>) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as TReq, res, next)).catch(next);
  };
}