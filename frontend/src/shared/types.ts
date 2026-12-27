export type Role = 'ADMIN' | 'DENTIST' | 'TECHNICIAN';

export type ServiceType =
  | 'FULL_DENTURE'
  | 'PARTIAL_DENTURE'
  | 'CROWN_BRIDGE'
  | 'IMPLANT'
  | 'ORTHODONTICS'
  | 'CAD_CAM';

export type OrderStatus =
  | 'PENDING_ASSIGNMENT'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'TRY_IN'
  | 'APPROVED'
  | 'NEEDS_REVISION'
  | 'DELIVERED'
  | 'CANCELLED';

export type Priority = 'LOW' | 'NORMAL' | 'HIGH';
export type FileCategory = 'IMPRESSION' | 'SCAN' | 'PHOTO' | 'PROGRESS' | 'FINAL';

export type User = {
  id: string;
  email: string;
  role: Role;
  fullName: string;
  phone: string | null;
  clinicName: string | null;
  isActive: boolean;
  refreshToken: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Order = {
  id: string;
  orderCode: string;
  dentistId: string;
  technicianId: string | null;
  serviceType: ServiceType;
  status: OrderStatus;
  description: string | null;
  priority: Priority;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  dentist: {
    id: string;
    email: string;
    fullName: string;
    role: string;
  };
  technician: {
    id: string;
    email: string;
    fullName: string;
    role: string;
  } | null;
  files: OrderFile[];
  statusLogs: OrderStatusLog[];
  messages: Message[];
};

export type OrderFile = {
  id: string;
  orderId: string;
  uploadedById: string;
  fileUrl: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  category: FileCategory;
  createdAt: string;
  uploadedBy: {
    id: string;
    fullName: string;
    email: string;
  };
};

export type OrderStatusLog = {
  id: string;
  orderId: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  changedById: string;
  note: string | null;
  createdAt: string;
  changedByUser?: {
    id: string;
    email: string;
    fullName: string;
  };
};

export type PortfolioItem = {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string;
  beforeImageUrl: string | null;
  category: ServiceType;
  isPublished: boolean;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    id: string;
    email: string;
    fullName: string;
  };
};

export type Message = {
  id: string;
  orderId: string | null;
  senderId: string;
  receiverId: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  sender?: { id: string; email: string; fullName: string };
  receiver?: { id: string; email: string; fullName: string };
  order?: { id: string; orderCode: string } | null;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type RegisterRequest = {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  clinicName?: string;
  role?: Role;
};
