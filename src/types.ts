export type UserRole = 'buyer' | 'vendor' | 'admin';

export type StoreCategory = 'Gadgets' | 'Cosmetics' | 'Services';

export type StoreStatus = 'pending' | 'approved' | 'suspended';

export type VerificationStatus = 'unverified' | 'pending' | 'verified';

export type OrderStatus =
  | 'pending'
  | 'paid_held'
  | 'ready'
  | 'ready_for_pickup'
  | 'inspection_window'
  | 'completed'
  | 'disputed'
  | 'refunded'
  | 'cancelled';

export type EscrowStatus = 'held' | 'released' | 'refunded' | 'disputed';

export type DeliveryOption = 'pickup' | 'campus_delivery';

export type PaymentStatus = 'paid_simulated' | 'pending' | 'paid_live';

export type PaymentMode = 'test_mock' | 'paystack';

export type NotificationType = 'order' | 'handoff' | 'dispute' | 'verification' | 'system';

export interface UserProfile {
  uid: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  storeId: string | null;
  phone: string;
  emailVerified: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Store {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  category: StoreCategory;
  description: string;
  location: string;
  contact?: string;
  hours?: string;
  isApproved: boolean;
  isVerified?: boolean;
  verificationStatus?: VerificationStatus;
  status?: StoreStatus;
  isOpen: boolean;
  logoUrl: string;
  bannerUrl: string;
  isSeed?: boolean;
  tag?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  storeId: string;
  storeName: string;
  name: string;
  description: string;
  price: number;
  category: StoreCategory;
  stock: number;
  imageUrl: string;
  isAvailable: boolean;
  isSeed?: boolean;
  tag?: string;
  createdAt?: unknown;
}

export interface OrderItem {
  productId: string;
  storeId: string;
  storeName: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  items: OrderItem[];
  storeIds: string[];
  totalAmount: number;
  deliveryOption: DeliveryOption;
  deliveryNote: string;
  paymentStatus: PaymentStatus;
  paymentMode?: PaymentMode;
  escrowStatus?: EscrowStatus;
  status: OrderStatus;
  handoffPinHash?: string;
  verifiedPinHash?: string;
  paidAt?: unknown;
  readyAt?: unknown;
  handoffVerifiedAt?: unknown;
  inspectionEndsAt?: unknown;
  completedAt?: unknown;
  disputeReason?: string;
  disputedAt?: unknown;
  resolvedAt?: unknown;
  resolutionNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderHandoffSecret {
  orderId: string;
  buyerId: string;
  handoffPin: string;
  createdAt?: unknown;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  orderId?: string | null;
  storeId?: string | null;
  type?: NotificationType;
  read: boolean;
  createdAt?: unknown;
}

export interface CartItem {
  productId: string;
  storeId: string;
  storeName: string;
  name: string;
  price: number;
  quantity: number;
  stock: number;
  imageUrl: string;
  category: StoreCategory;
}
