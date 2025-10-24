import type { SupplyPriceRange } from "@/constants/supply";

export interface SupplyListing {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  description: string;
  priceRange: SupplyPriceRange;
  availability: string;
  deliveryAreas: string[];
  imageUrl?: string;
  contactVisible: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface CreateSupplyListingInput {
  ownerId: string;
  name: string;
  category: string;
  description: string;
  priceRange: SupplyPriceRange;
  availability: string;
  deliveryAreas: string[];
  imageUrl?: string;
  contactVisible?: boolean;
}

export interface UpdateSupplyListingInput {
  name?: string;
  category?: string;
  description?: string;
  priceRange?: SupplyPriceRange;
  availability?: string;
  deliveryAreas?: string[];
  imageUrl?: string | null;
  contactVisible?: boolean;
}
