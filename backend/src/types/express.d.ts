import { Request } from 'express';

declare module 'express-serve-static-core' {
  interface Request {
    csrfToken?: () => string;
    session?: any;
    user?: {
      userId: string;
      email: string;
      role: string;
    };
  }
}
