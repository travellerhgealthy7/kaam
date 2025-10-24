import type { BudgetRange, ProjectCategory } from "@/constants/listing";

export interface ProjectListing {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  location: string;
  category: ProjectCategory;
  budget: BudgetRange;
  contactVisible: boolean;
  createdAt: number;
  updatedAt: number;
  contactRevealCount: number;
}

export interface CreateProjectListingInput {
  ownerId: string;
  title: string;
  description: string;
  location: string;
  category: ProjectCategory;
  budget: BudgetRange;
  contactVisible?: boolean;
}
