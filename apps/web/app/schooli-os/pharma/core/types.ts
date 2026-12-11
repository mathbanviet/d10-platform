export type FacilityType = "pharmacy" | "clinic" | "hospital";

export type ItemKind =
  | "drug"
  | "supplement"
  | "medical_supply"
  | "cosmeceutical";

export type ControlClass =
  | "otc"
  | "rx"
  | "antibiotic"
  | "narcotic"
  | "psychotropic"
  | "precursor"
  | "cold_chain";

export type StorageTemp = "room_15_30" | "cool_8_15" | "cold_2_8";

export type LotStatus = "active" | "quarantined" | "recalled" | "expired";

export interface ActiveIngredient {
  id: string;
  code: string;
  innName: string;
  atcCode?: string;
  therapeuticGroup: string;
  isHighAlert: boolean;
}

export interface ItemIngredientLink {
  ingredientId: string;
  innName: string;
  strengthValue: number;
  strengthUnit: string;
}

export interface UnitConversion {
  unitName: string;
  factorToBase: number; // VD: Hộp = 100, Vỉ = 10, Viên = 1
  retailPrice: number;  // VND
  unitBarcode?: string;
  isDefaultSale?: boolean;
}

export interface CatalogItem {
  id: string;
  sku: string;
  barcode?: string;
  nationalDrugCode?: string;
  registrationNo?: string;
  tradeName: string;
  dosageForm: string;
  strengthText: string;
  manufacturer: string;
  itemKind: ItemKind;
  controlClass: ControlClass;
  storageTemp: StorageTemp;
  baseUnit: string;
  vatRate: number;
  minStockBase: number;
  isBhytCovered: boolean;
  ingredients: ItemIngredientLink[];
  units: UnitConversion[];
}

export interface InventoryLot {
  id: string;
  facilityId: string;
  itemId: string;
  lotNumber: string;
  manufactureDate?: string; // YYYY-MM-DD
  expiryDate: string;       // YYYY-MM-DD
  costPriceBase: number;
  qtyOnHandBase: number;
  qtyReservedBase: number;
  status: LotStatus;
}

export interface FefoAllocationSlice {
  lotId: string;
  lotNumber: string;
  expiryDate: string;
  allocatedBaseQty: number;
  daysToExpiry: number;
  nearExpiryWarning: boolean;
}

export interface FefoAllocationPlan {
  itemId: string;
  requiredBaseQty: number;
  allocatedTotalBase: number;
  shortageBaseQty: number;
  slices: FefoAllocationSlice[];
  blockedExpiredLotsCount: number;
}

export interface ClinicalSafetyAlert {
  severity: "info" | "warn" | "danger";
  code:
    | "DUPLICATE_INGREDIENT"
    | "ALLERGY_MATCH"
    | "RX_REQUIRED"
    | "CONTROLLED_SUBSTANCE"
    | "COLD_CHAIN"
    | "NEAR_EXPIRY"
    | "EXPIRED_BLOCKED";
  message: string;
  affectedItemIds: string[];
}

export interface StructuredDosage {
  morning: string;
  noon: string;
  afternoon: string;
  evening: string;
  mealTiming: string;
  usageNote: string;
}