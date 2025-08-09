
export enum OrderStatus {
  Created = 'Created',
  Confirmed = 'Confirmed',
  Dispatched = 'Dispatched',
  Canceled = 'Canceled',
  Delivered = 'Delivered',
}

export enum MessageStatus {
  Sent = 'Sent',
  Failed = 'Failed',
  Pending = 'Pending',
  Queued = 'Queued',
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
}

export interface Order {
  id: string;
  customer: Customer;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  messageStatus: MessageStatus;
  trackingNumber?: string;
  trackingHistory: {
    status: string;
    location: string;
    timestamp: string;
  }[];
  messageHistory: {
    template: string;
    status: MessageStatus;
    timestamp: string;
    retries: number;
    error?: string;
  }[];
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'error' | 'warn';
  message: string;
  details?: Record<string, any>;
}

export enum WebhookStatus {
  Active = 'active',
  Inactive = 'inactive',
}

export interface Webhook {
  id: string;
  name: string;
  url: string;
  message: string;
  status: WebhookStatus;
  availableVariables: string[];
}

export interface MessageTemplate {
  id: string;
  name: string;
  content: string;
  category: string;
}