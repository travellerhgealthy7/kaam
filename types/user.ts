export type UserRole = "client" | "contractor" | "designer" | "supplier" | "agent";

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  name?: string;
  phone?: string;
  city?: string;
  companyName?: string;
  services?: string[];
  profileImageUrl?: string;
  isVerified?: boolean;
  supplyCategories?: string[];
  agentSpecialties?: string[];
  profileCompleted: boolean;
  createdAt: number;
  updatedAt: number;
}
