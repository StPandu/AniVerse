import { PrismaClient } from '@prisma/client';
import { FRANCHISES } from '../src/franchises/data.js';

const prisma = new PrismaClient();

// Idempotent: safe to run repeatedly. Replaces each franchise's rows from the curated dataset.
for (const f of FRANCHISES) {
  const row = await prisma.animeFranchise.upsert({
    where: { slug: f.slug },
    update: { name: f.name, description: f.description },
    create: { slug: f.slug, name: f.name, description: f.description },
  });
  await prisma.franchiseRelationship.deleteMany({ where: { franchiseId: row.id } });
  await prisma.franchiseEntry.deleteMany({ where: { franchiseId: row.id } });
  await prisma.franchiseEntry.createMany({
    data: f.entries.map((e) => ({
      franchiseId: row.id, malId: e.malId, title: e.title, entryType: e.type,
      releaseOrder: e.release, chronoOrder: e.chrono, recommendedOrder: e.recommended, note: e.note ?? null,
    })),
  });
  await prisma.franchiseRelationship.createMany({
    data: f.edges.map((e) => ({
      franchiseId: row.id, sourceMalId: e.from, targetMalId: e.to, relationshipType: e.type, explanation: e.explanation,
    })),
  });
  console.log(`Seeded franchise: ${f.name}`);
}
await prisma.$disconnect();
