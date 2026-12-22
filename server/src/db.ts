import { PrismaClient } from '@prisma/client';

// Single shared client. All queries go through Prisma's parameterised API, which
// is what protects us from SQL injection (no string-built SQL anywhere).
export const prisma = new PrismaClient();
