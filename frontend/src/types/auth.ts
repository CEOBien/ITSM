export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  orgUnitId: string | null;
  permissions: string[];
}

export interface UserProfile extends AuthUser {
  phone: string | null;
  orgUnit: { id: string; name: string; code: string } | null;
  roles: { id: string; code: string; name: string }[];
}
