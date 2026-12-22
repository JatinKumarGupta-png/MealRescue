import prisma from '../shared/prisma.js';
import ApiError from '../utils/ApiError.js';

/**
 * Verifies that req.user is an OrganizationMember of the target organization.
 * Admins bypass membership checks only when allowAdmin = true.
 */
export function requireOrgMember({
  paramName = 'id',
  allowedMemberRoles = ['OWNER', 'MANAGER', 'STAFF'],
  allowAdmin = false,
} = {}) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return next(new ApiError(401, 'Authentication required'));
      }

      if (allowAdmin && req.user.role === 'ADMIN') {
        return next();
      }

      const organizationId = req.params?.[paramName] || req.body?.organizationId;
      if (!organizationId) {
        return next(new ApiError(400, 'Organization identifier is required'));
      }

      const membership = await prisma.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            userId: req.user.id,
            organizationId,
          },
        },
        include: {
          organization: true,
        },
      });

      if (!membership) {
        return next(new ApiError(403, 'Forbidden: you do not belong to this organization'));
      }

      if (!allowedMemberRoles.includes(membership.memberRole)) {
        return next(new ApiError(403, 'Forbidden: insufficient organization member role'));
      }

      req.orgMembership = membership;
      req.organization = membership.organization;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

export default requireOrgMember;
