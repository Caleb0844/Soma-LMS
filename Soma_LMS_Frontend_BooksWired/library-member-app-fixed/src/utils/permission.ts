/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export function isRoleAllowed(userRole: string | undefined, allowedRoles: string[]): boolean {
  if (!userRole) return false;
  
  const normalize = (r: string) => {
    const clean = r.toUpperCase().replace(/[\s_]+/g, '');
    if (clean === 'LIBRARYMANAGER') return 'BRANCHMANAGER';
    return clean;
  };

  const normUser = normalize(userRole);
  const normAllowed = allowedRoles.map(normalize);
  
  return normAllowed.includes(normUser);
}
