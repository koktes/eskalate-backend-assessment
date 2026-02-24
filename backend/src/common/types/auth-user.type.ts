import { UserRole } from '../constants/roles.enum';

export type AuthUser = {
  sub: string;
  role: UserRole;
};
