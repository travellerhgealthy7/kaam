export interface PortfolioItem {
  id: string;
  ownerId: string;
  title: string;
  description?: string;
  imageUrl?: string;
  projectUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CreatePortfolioItemInput {
  ownerId: string;
  title: string;
  description?: string;
  imageUrl?: string;
  projectUrl?: string;
}

export interface UpdatePortfolioItemInput {
  title?: string;
  description?: string | null;
  imageUrl?: string | null;
  projectUrl?: string | null;
}
