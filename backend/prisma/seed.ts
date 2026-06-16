// Prisma seed — run via: npx prisma db seed
// Seeds static reference data, the RBAC catalog (roles + features), and the
// bootstrap admin user. Idempotent: safe to run repeatedly.
// Do NOT add business users, test users, demo data, or sample business records.
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/shared/libraries/password';
import {
  ALL_FEATURE_KEYS,
  SYSTEM_ROLES,
  ROLE_FEATURE_MATRIX,
  type SystemRole,
} from '../src/shared/constants/FEATURES';

const prisma = new PrismaClient();

const ORG_ID = 'default-community-tenant';

async function seedDefaultOrganization(): Promise<void> {
  await prisma.organization.upsert({
    where: { id: ORG_ID },
    update: {},
    create: { id: ORG_ID, name: ORG_ID, createdBy: 'system', updatedBy: 'system' },
  });
}

async function seedLicenses(): Promise<void> {
  const licenses = [
    { id: 'MIT',               name: 'MIT License',                             isCopyleft: false },
    { id: 'Apache-2.0',        name: 'Apache License 2.0',                      isCopyleft: false },
    { id: 'GPL-2.0-only',      name: 'GNU General Public License v2.0 only',   isCopyleft: true  },
    { id: 'GPL-2.0-or-later',  name: 'GNU General Public License v2.0+',       isCopyleft: true  },
    { id: 'GPL-3.0-only',      name: 'GNU General Public License v3.0 only',   isCopyleft: true  },
    { id: 'GPL-3.0-or-later',  name: 'GNU General Public License v3.0+',       isCopyleft: true  },
    { id: 'LGPL-2.1-only',     name: 'GNU Lesser GPL v2.1 only',               isCopyleft: true  },
    { id: 'LGPL-2.1-or-later', name: 'GNU Lesser GPL v2.1+',                   isCopyleft: true  },
    { id: 'LGPL-3.0-only',     name: 'GNU Lesser GPL v3.0 only',               isCopyleft: true  },
    { id: 'AGPL-3.0-only',     name: 'GNU Affero GPL v3.0 only',               isCopyleft: true  },
    { id: 'MPL-2.0',           name: 'Mozilla Public License 2.0',             isCopyleft: true  },
    { id: 'BSD-2-Clause',      name: 'BSD 2-Clause Simplified License',        isCopyleft: false },
    { id: 'BSD-3-Clause',      name: 'BSD 3-Clause New or Revised License',    isCopyleft: false },
    { id: 'ISC',               name: 'ISC License',                            isCopyleft: false },
    { id: 'CDDL-1.0',          name: 'Common Development and Distribution',    isCopyleft: true  },
    { id: 'EPL-2.0',           name: 'Eclipse Public License 2.0',             isCopyleft: true  },
    { id: 'Unlicense',         name: 'The Unlicense',                          isCopyleft: false },
    { id: 'CC0-1.0',           name: 'Creative Commons Zero v1.0 Universal',   isCopyleft: false },
  ];

  for (const license of licenses) {
    await prisma.license.upsert({
      where: { id: license.id },
      update: { name: license.name, isCopyleft: license.isCopyleft },
      create: license,
    });
  }
}

/** Seed the feature catalog; returns a key → id map. */
async function seedFeatures(): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  for (const key of ALL_FEATURE_KEYS) {
    const existing = await prisma.feature.findFirst({ where: { key, deletedAt: null } });
    const feature =
      existing ??
      (await prisma.feature.create({
        data: { id: randomUUID(), key, description: key.replace(/_/g, ' ').toLowerCase() },
      }));
    map.set(key, feature.id);
  }
  return map;
}

/** Seed the four system roles; returns a name → id map. */
async function seedRoles(): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  for (const name of Object.values(SYSTEM_ROLES)) {
    const existing = await prisma.role.findFirst({
      where: { organizationId: ORG_ID, name, deletedAt: null },
    });
    const role =
      existing ??
      (await prisma.role.create({
        data: {
          id: randomUUID(),
          organizationId: ORG_ID,
          name,
          description: `${name} system role`,
          isSystem: true,
          createdBy: 'system',
          updatedBy: 'system',
        },
      }));
    map.set(name, role.id);
  }
  return map;
}

async function seedRoleFeatures(
  roleIds: Map<string, string>,
  featureIds: Map<string, string>,
): Promise<void> {
  for (const [roleName, featureKeys] of Object.entries(ROLE_FEATURE_MATRIX)) {
    const roleId = roleIds.get(roleName);
    if (!roleId) continue;
    for (const key of featureKeys) {
      const featureId = featureIds.get(key);
      if (!featureId) continue;
      await prisma.roleFeature.upsert({
        where: { roleId_featureId: { roleId, featureId } },
        update: {},
        create: { roleId, featureId, assignedBy: 'system' },
      });
    }
  }
}

/** Bootstrap admin per the spec: aditya / aditya, granted SUPER_ADMIN. */
async function seedAdminUser(roleIds: Map<string, string>): Promise<void> {
  const username = 'aditya';
  let user = await prisma.user.findFirst({ where: { username, deletedAt: null } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        id: randomUUID(),
        organizationId: ORG_ID,
        username,
        email: 'aditya@helixtrace.local',
        passwordHash: await hashPassword('aditya'),
        firstName: 'Aditya',
        status: 'active',
        createdBy: 'system',
        updatedBy: 'system',
      },
    });
  }

  const superAdminId = roleIds.get(SYSTEM_ROLES.SUPER_ADMIN as SystemRole);
  if (superAdminId) {
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: superAdminId } },
      update: {},
      create: { userId: user.id, roleId: superAdminId, assignedBy: 'system' },
    });
  }
}

async function main(): Promise<void> {
  await seedDefaultOrganization();
  await seedLicenses();
  const featureIds = await seedFeatures();
  const roleIds = await seedRoles();
  await seedRoleFeatures(roleIds, featureIds);
  await seedAdminUser(roleIds);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
