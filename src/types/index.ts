export type UserRole =
  | 'Sales Representative'
  | 'Sales Manager'
  | 'S&RO Director'
  | 'Executive'
  | 'S&RO Staff'
  | 'Legal & Compliance'
  | 'Warehousing'
  | 'Finance'
  | 'Marketing';

export interface SeededUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  branch?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  branch?: string;
}

export type LeadStatus = 'New' | 'Assigned' | 'Contacted' | 'Qualified' | 'Converted' | 'Unqualified';

export interface Lead {
  id: string; // e.g. LEAD-001
  name: string;
  email: string;
  phone?: string;
  source: 'Web enquiry' | 'Referral' | 'Event' | 'Partner' | 'Direct';
  sourceRef: string; // e.g. WEB-2026-1026
  assignedTo: string; // e.g. Alex Morgan
  assignedStatus: 'Active' | 'Inactive';
  customerNeed: string;
  estimatedValue: number;
  capturedAt: string;
  status: LeadStatus;
  opportunityId?: string; // e.g. OPP-001
  timeline: {
    date: string;
    action: string;
    actor: string;
  }[];
}

export type OpportunityStage = 'New' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Closed Won' | 'Closed Lost';

export interface OpportunityStageHistoryEntry {
  actor: string;
  timestamp: string;
  fromStage?: OpportunityStage | null;
  toStage: OpportunityStage;
  reason?: string;
}

export interface Opportunity {
  id: string; // OPP-001
  title: string;
  customerName: string;
  tier: 'Trade' | 'Retail' | 'Wholesale';
  stage: OpportunityStage;
  amount: number;
  originalAmount?: number;
  assignedRep: string;
  probability: number; // 0 to 100
  expectedCloseDate: string;
  linkedQuoteId?: string; // QUO-001
  linkedLeadId?: string; // LEAD-001
  notes?: string;
  stageHistory?: OpportunityStageHistoryEntry[];
}

export type QuotationStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Sent'
  | 'Negotiating'
  | 'Accepted'
  | 'Converted'
  | 'Rejected'
  | 'Expired';

export interface QuotationLineItem {
  id: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  stockStatus: 'In Stock' | 'Low Stock' | 'Not checked' | 'Reserved' | 'Short';
  lineTotal: number;
  shortfall?: number;
  expectedArrival?: string;
  promoCode?: string;
  promoDiscount?: number;
  promoError?: string;
}

export interface QuotationSnapshot {
  items: QuotationLineItem[];
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  finalTotal: number;
  validUntil: string;
  paymentTerms: string;
  deliveryTerms: string;
  notes: string;
}

export interface QuotationRevision {
  id: string;
  quotationId: string;
  revisionNumber: number;
  snapshot: QuotationSnapshot;
  createdAt: string;
  createdBy: string;
  summary: string;
}

export interface Quotation {
  id: string; // QUO-001
  revisionNumber: number; // 2
  opportunityId: string; // OPP-001
  opportunityTitle: string;
  customerName: string;
  customerTier: string; // Summit Adventures · Trade
  priceListName: string; // Trade 2026 · Active
  status: QuotationStatus;
  validFrom: string; // YYYY-MM-DD
  validUntil: string; // YYYY-MM-DD
  paymentTerms?: string; // Net 30
  deliveryTerms?: string; // Standard Freight · FOB Denver
  lineItems: QuotationLineItem[];
  subtotalGross: number; // 2400.00
  discountPercent: number; // 15
  discountAmount: number; // 360.00
  mountainBucksAvailable: number; // 420
  finalTotal: number; // 2040.00
  notes: string;
  promoEligible: boolean;
  promoMessage: string;
  warehouseStatus: 'Offline' | 'Online' | 'Checked';
  warehouseLastChecked: string;
  nonStandardLegalTerms?: boolean;
  legalReviewStatus?: 'Not Required' | 'Pending Legal Review' | 'Approved' | 'Redlines Required' | 'Rejected';
  legalStatus?: 'Not required' | 'Pending' | 'Approved' | 'Redlined' | 'Rejected';
  legalNotes?: string;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  discountApprovalStatus?: 'Not Required' | 'Pending' | 'Approved' | 'Rejected';
  discountApprovalComment?: string;
  discountApprovalId?: string;
  customerAcceptedAt?: string;
  mountainBucksRedeemed?: number;
  appliedPromoCodes?: string[];
}

export type ApprovalStatus = 'Pending' | 'Approved' | 'Rejected';

export interface DiscountApproval {
  id: string; // e.g. APPR-001
  quotationId: string;
  discountPercent: number;
  discountAmount: number;
  requiredRole: 'Sales Manager' | 'S&RO Director';
  status: ApprovalStatus;
  comment?: string;
  createdBy: string;
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface DiscountBudgetTracker {
  fiscalYear: string;
  allocatedBudget: number;
  remainingBudget: number;
  utilizedBudget: number;
}

export type LegalReviewStatus = 'Pending' | 'Approved' | 'Redlined' | 'Rejected';

export interface LegalReviewHistoryEntry {
  actor: string;
  date: string;
  decision: LegalReviewStatus | 'Submitted' | 'Resubmitted';
  comment: string;
}

export interface LegalReview {
  id: string; // e.g. LGL-QUO-001
  quotationId: string;
  termsNote: string;
  status: LegalReviewStatus;
  history: LegalReviewHistoryEntry[];
  createdAt?: string;
  updatedAt?: string;
}

export interface NegotiationRound {
  quotationId?: string;
  revisionNumber?: number;
  round: number;
  offeredPrice: number;
  terms: string;
  clientFeedback: string;
  date: string;
  contactMethod?: string;
  status: 'Completed' | 'Pending' | 'Accepted';
}

export interface SalesOrder {
  id: string; // SO-002
  quoteId: string; // QUO-001
  opportunityId: string;
  customerName: string;
  orderTotal: number;
  status: 'Draft' | 'Confirmed' | 'Packing' | 'Shipped' | 'Delivered' | 'Cancelled';
  createdAt: string;
  handoverTime?: string;
  warehouseAcknowledgedTime?: string;
  customerAccepted: boolean;
  stockReserved: boolean;
  discountApproved: boolean;
  legalApproved: boolean;
  transmissionFailed?: boolean;
  paymentMethod?: 'Cash' | 'Card';
  customerAcceptedAt?: string;
  mountainBucksRedeemed?: number;
  appliedPromoCodes?: string[];
}

export interface MountainBucksHistoryEntry {
  date: string;
  kind: 'earn' | 'redeem' | 'expire';
  amount: number;
  ref: string;
}

export interface CustomerLoyaltyAccount {
  id: string;
  customerName: string;
  tier: 'Retail' | 'Trade';
  balance: number;
  history: MountainBucksHistoryEntry[];
}

export interface ConversionCheckItem {
  key: 'accepted' | 'not_expired' | 'discount' | 'legal' | 'stock';
  label: string;
  satisfied: boolean;
  reason: string;
  fixLink?: string;
  fixActionLabel?: string;
}

export interface ConversionReadiness {
  canConvert: boolean;
  checks: ConversionCheckItem[];
}

export interface DailySummary {
  id: string;
  date: string; // YYYY-MM-DD
  closedDealsCount: number;
  wonCount: number;
  lostCount: number;
  revenueEarned: number;
  unrealizedRevenue: number;
  cashReceipts: number;
  cardReceipts: number;
  salesTax: number;
  redemptionsTotal?: number;
  generatedBy: string;
  generatedAt: string;
  status: 'Generated' | 'Submitted';
}

export interface CancellationRefundRequest {
  id: string; // REQ-014
  orderId: string; // SO-002
  reason: string;
  requestedAt: string;
  financeNotified: string;
  status: 'Pending Finance' | 'Approved' | 'Rejected';
  details: string;
}

export type SalesChannel = 'Approved List' | 'Direct Sales' | 'E-Commerce';
export type ProductCategory = 'Apparel' | 'Footwear' | 'Equipment';

export interface ProductItem {
  sku: string;
  name: string;
  category: ProductCategory;
  channels?: ('Direct Sales' | 'E-Commerce')[];
  basePrice: number;
  tradePrice: number;
  stock: number;
  stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
  expectedArrival?: string;
}

export interface PromotionalRuleAppliesTo {
  skus?: string[];
  customerTiers?: ('Retail' | 'Trade')[];
}

export interface PromotionalRule {
  id: string;
  name: string;
  code: string;
  kind: 'percent' | 'fixed';
  amount: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  appliesTo?: PromotionalRuleAppliesTo;
  condition?: string;
  scope?: string;
  period?: string;
  discountText?: string;
  status: 'Ineligible' | 'Scheduled' | 'Expired' | 'Active';
  categories?: ProductCategory[];
  channels?: ('Direct Sales' | 'E-Commerce')[];
}

export interface BudgetRequest {
  fiscalYear: string;
  requestedAmount: number;
  submissionStatus: 'Not submitted' | 'Submitted';
  financeStatus: 'Not received' | 'Pending Review' | 'Approved' | 'Rejected';
  approvedBudget: number | null;
  budgetUtilization: number | null;
  submittedAt?: string;
}

export interface RepresentativeQuota {
  name: string;
  repId: string;
  branch: 'Denver' | 'Boulder' | 'Aspen';
  quota: number;
  closedWonRevenue: number;
  attainmentPercent: number;
}

export type FeedbackRating = 'positive' | 'negative';

export interface PostSalesFeedback {
  id: string;
  orderId: string;
  rating: FeedbackRating;
  comment?: string;
  recordedBy: string;
  createdAt: string;
}

export type NotificationOutcome =
  | 'Approved'
  | 'Rejected'
  | 'Redlined'
  | 'Confirmed'
  | 'Shortage'
  | string;

export interface NotificationResolution {
  outcome: NotificationOutcome;
  by: string;
  at: string;
}

export type NotificationType =
  | 'discount_approval'
  | 'legal_review'
  | 'stock_reservation'
  | 'quotation'
  | 'sales_order'
  | 'lead'
  | 'opportunity'
  | 'negotiation'
  | 'budget'
  | 'warehouse'
  | string;

export interface NotificationItem {
  id: string;
  role: UserRole;
  type: NotificationType;
  itemId?: string;
  title: string;
  body: string;
  link: string;
  createdAt: string;
  readAt?: string;
  resolved?: NotificationResolution;
  actor?: string;
}

export type ReservationStatus = 'Pending' | 'Confirmed' | 'Shortage';

export interface ReservationItem {
  sku: string;
  qty: number;
}

export interface ReservationShortage {
  sku: string;
  shortfall: number;
  expectedArrival: string;
}

export interface WarehouseReservation {
  id: string;
  quotationId: string;
  orderRef?: string;
  items: ReservationItem[];
  status: ReservationStatus;
  shortage?: ReservationShortage[];
  createdAt: string;
  decidedBy?: string;
  decidedAt?: string;
}

export interface ForecastRow {
  product: string;
  month: string;
  expectedRevenue: number;
  units?: number;
  opportunityCount?: number;
  probabilityAvg?: number;
}

export interface SalesForecast {
  id: string; // e.g. FCST-001
  sentBy: string;
  sentAt: string;
  summary: string;
  totalExpectedRevenue: number;
  totalDeals: number;
  rows: ForecastRow[];
}

export interface CampaignFeedbackMetric {
  campaignCode: string;
  campaignName: string;
  kind: 'percent' | 'fixed' | 'seasonal';
  discountValue: number;
  startDate: string;
  endDate: string;
  leadsTouched: number;
  quotationsIssued: number;
  ordersWon: number;
  revenueGenerated: number;
  conversionRatePercent: number;
  status: 'Converting' | 'Unused' | 'Expired';
}


