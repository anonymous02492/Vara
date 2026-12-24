export type UserRole = 'buyer' | 'vendor' | 'admin';

export type StoreCategory = 'Gadgets' | 'Cosmetics' | 'Services';

export type StoreStatus = 'pending' | 'approved' | 'suspended';

export type OrderStatus = 'pending' | 'ready' | 'completed' | 'cancelled';

export type DeliveryOption = 'pickup' | 'campus_delivery';

export type PaymentStatus = 'paid_simulated' | 'pending';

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
  isApproved: boolean;
  isVerified?: boolean;
  status?: StoreStatus;
  isOpen: boolean;
  logoUrl: string;
  bannerUrl: string;
  isSeed?: boolean;
  tag?: string;
  createdAt?: unknown;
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
  status: OrderStatus;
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
