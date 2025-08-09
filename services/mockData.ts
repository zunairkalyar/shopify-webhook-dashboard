import { Order, OrderStatus, MessageStatus, LogEntry, Webhook, WebhookStatus, MessageTemplate } from '../types';

const now = new Date();
const d = (days) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

export const allPossibleWebhookVariables = [
  { name: 'Customer Name', value: '[CustomerName]' },
  { name: 'Order ID', value: '[OrderID]' },
  { name: 'Order Total', value: '[OrderTotal]' },
  { name: 'Shop Name', value: '[ShopName]' },
  { name: 'Tracking Number', value: '[TrackingNumber]' },
  { name: 'Tracking URL', value: '[TrackingURL]' },
  { name: 'Product Name', value: '[ProductName]' },
  { name: 'Customer Email', value: '[CustomerEmail]' },
  { name: 'Shipping Address', value: '[ShippingAddress]' },
  { name: 'Discount Code', value: '[DiscountCode]' },
];


export const initialOrders: Order[] = [
  {
    id: 'SHP-1001',
    customer: { id: 'CUS-001', name: 'Alice Johnson', email: 'alice@example.com', phone: '+12223334444' },
    status: OrderStatus.Dispatched,
    createdAt: d(1).toISOString(),
    updatedAt: d(0).toISOString(),
    messageStatus: MessageStatus.Sent,
    trackingNumber: 'TCS-123456789',
    trackingHistory: [
        { status: 'Shipment Information Received', location: 'Lahore', timestamp: d(1).toISOString() },
        { status: 'In Transit to Destination Facility', location: 'Regional Hub', timestamp: d(0).toISOString() },
    ],
    messageHistory: [
      { template: 'Order Created', status: MessageStatus.Sent, timestamp: d(1).toISOString(), retries: 0 },
      { template: 'Order Confirmed', status: MessageStatus.Sent, timestamp: d(1).toISOString(), retries: 0 },
      { template: 'Order Dispatched', status: MessageStatus.Sent, timestamp: d(0).toISOString(), retries: 0 },
    ],
  },
  {
    id: 'SHP-1002',
    customer: { id: 'CUS-002', name: 'Bob Smith', email: 'bob@example.com', phone: '+13334445555' },
    status: OrderStatus.Canceled,
    createdAt: d(2).toISOString(),
    updatedAt: d(1).toISOString(),
    messageStatus: MessageStatus.Sent,
    trackingHistory: [],
    messageHistory: [
        { template: 'Order Created', status: MessageStatus.Sent, timestamp: d(2).toISOString(), retries: 0 },
        { template: 'Order Canceled', status: MessageStatus.Sent, timestamp: d(1).toISOString(), retries: 0 }
    ]
  },
  {
    id: 'SHP-1003',
    customer: { id: 'CUS-003', name: 'Charlie Brown', email: 'charlie@example.com', phone: '+14445556666' },
    status: OrderStatus.Confirmed,
    createdAt: d(0).toISOString(),
    updatedAt: d(0).toISOString(),
    messageStatus: MessageStatus.Pending,
    trackingHistory: [],
    messageHistory: [
        { template: 'Order Created', status: MessageStatus.Sent, timestamp: d(0).toISOString(), retries: 0 },
        { template: 'Order Confirmed', status: MessageStatus.Pending, timestamp: d(0).toISOString(), retries: 0, error: 'Messaging gateway timeout' }
    ]
  },
  {
    id: 'SHP-1004',
    customer: { id: 'CUS-004', name: 'Diana Prince', email: 'diana@example.com', phone: '+15556667777' },
    status: OrderStatus.Created,
    createdAt: d(2).toISOString(),
    updatedAt: d(2).toISOString(),
    messageStatus: MessageStatus.Failed,
    trackingHistory: [],
    messageHistory: [
        { template: 'Order Created', status: MessageStatus.Failed, timestamp: d(2).toISOString(), retries: 3, error: 'Invalid phone number' }
    ]
  },
  {
    id: 'SHP-1005',
    customer: { id: 'CUS-005', name: 'Ethan Hunt', email: 'ethan@example.com', phone: '+16667778888' },
    status: OrderStatus.Delivered,
    createdAt: d(3).toISOString(),
    updatedAt: d(0).toISOString(),
    messageStatus: MessageStatus.Sent,
    trackingNumber: 'TCS-987654321',
    trackingHistory: [
      { status: 'Shipment Information Received', location: 'Karachi', timestamp: d(3).toISOString() },
      { status: 'In Transit to Destination Facility', location: 'Regional Hub', timestamp: d(2).toISOString() },
      { status: 'Arrived at Local Courier Facility', location: 'Islamabad', timestamp: d(1).toISOString() },
      { status: 'Out for Delivery', location: 'Islamabad', timestamp: d(0).toISOString() },
      { status: 'Delivered Successfully', location: 'Customer Address', timestamp: d(0).toISOString() },
    ],
    messageHistory: [
      { template: 'Order Created', status: MessageStatus.Sent, timestamp: d(2).toISOString(), retries: 0 },
      { template: 'Order Confirmed', status: MessageStatus.Sent, timestamp: d(2).toISOString(), retries: 0 },
      { template: 'Order Dispatched', status: MessageStatus.Sent, timestamp: d(1).toISOString(), retries: 0 },
      { template: 'Order Delivered', status: MessageStatus.Sent, timestamp: d(0).toISOString(), retries: 0 }
    ],
  },
  // Add more orders for chart data
  {
    id: 'SHP-1006',
    customer: { id: 'CUS-006', name: 'Frank Castle', email: 'frank@example.com', phone: '+1112223333' },
    status: OrderStatus.Dispatched,
    createdAt: d(4).toISOString(),
    updatedAt: d(3).toISOString(),
    messageStatus: MessageStatus.Sent,
    trackingNumber: 'TCS-111222333',
    trackingHistory: [],
    messageHistory: [{ template: 'Order Dispatched', status: MessageStatus.Sent, timestamp: d(3).toISOString(), retries: 0 }],
  },
  {
    id: 'SHP-1007',
    customer: { id: 'CUS-007', name: 'Grace Hopper', email: 'grace@example.com', phone: '+1445556666' },
    status: OrderStatus.Delivered,
    createdAt: d(10).toISOString(),
    updatedAt: d(7).toISOString(),
    messageStatus: MessageStatus.Sent,
    trackingNumber: 'TCS-445556666',
    trackingHistory: [],
    messageHistory: [{ template: 'Order Delivered', status: MessageStatus.Sent, timestamp: d(7).toISOString(), retries: 0 }],
  },
  {
    id: 'SHP-1008',
    customer: { id: 'CUS-008', name: 'Heidi Lamar', email: 'heidi@example.com', phone: '+1778889999' },
    status: OrderStatus.Created,
    createdAt: d(1).toISOString(),
    updatedAt: d(1).toISOString(),
    messageStatus: MessageStatus.Queued,
    trackingHistory: [],
    messageHistory: [],
  },
  {
    id: 'SHP-1009',
    customer: { id: 'CUS-009', name: 'Ivan Drago', email: 'ivan@example.com', phone: '+1998887777' },
    status: OrderStatus.Confirmed,
    createdAt: d(5).toISOString(),
    updatedAt: d(5).toISOString(),
    messageStatus: MessageStatus.Sent,
    trackingHistory: [],
    messageHistory: [],
  },
  {
    id: 'SHP-1010',
    customer: { id: 'CUS-010', name: 'Judy Garland', email: 'judy@example.com', phone: '+1665554444' },
    status: OrderStatus.Dispatched,
    createdAt: d(5).toISOString(),
    updatedAt: d(4).toISOString(),
    messageStatus: MessageStatus.Sent,
    trackingNumber: 'TCS-665554444',
    trackingHistory: [],
    messageHistory: [],
  },
  {
    id: 'SHP-1011',
    customer: { id: 'CUS-011', name: 'Ken Thompson', email: 'ken@example.com', phone: '+1332221111' },
    status: OrderStatus.Created,
    createdAt: d(2).toISOString(),
    updatedAt: d(2).toISOString(),
    messageStatus: MessageStatus.Pending,
    trackingHistory: [],
    messageHistory: [],
  },
];


export const initialLogs: LogEntry[] = [
    {
        id: 'LOG-1',
        timestamp: d(0).toISOString(),
        level: 'info',
        message: 'Webhook received: Order Dispatched (SHP-1001)',
        details: { orderId: 'SHP-1001' }
    },
    {
        id: 'LOG-2',
        timestamp: d(2).toISOString(),
        level: 'error',
        message: 'Failed to send message for order SHP-1004 after 3 retries.',
        details: { orderId: 'SHP-1004', reason: 'Invalid phone number' }
    },
    {
        id: 'LOG-3',
        timestamp: d(1).toISOString(),
        level: 'warn',
        message: 'Messaging service experienced high latency.',
        details: { service: 'PrimaryGateway', latency: '1500ms' }
    }
];

export const initialWebhooks: Webhook[] = [
  {
    id: 'wh-1',
    name: 'Order create',
    url: 'https://orderalert.io/api/webh...',
    message: 'Hello [CustomerName], Thank yo...',
    status: WebhookStatus.Active,
    availableVariables: ['[CustomerName]', '[OrderID]', '[OrderTotal]', '[ShopName]'],
  },
  {
    id: 'wh-2',
    name: 'Order fulfillment',
    url: 'https://orderalert.io/api/webh...',
    message: 'Assalam Alaikum,...',
    status: WebhookStatus.Active,
    availableVariables: ['[CustomerName]', '[OrderID]', '[TrackingNumber]', '[TrackingURL]'],
  },
  {
    id: 'wh-3',
    name: 'Order cancel',
    url: 'https://orderalert.io/api/webh...',
    message: 'Hi [CustomerName], we regret to i...',
    status: WebhookStatus.Active,
    availableVariables: ['[CustomerName]', '[OrderID]'],
  },
];

export const mockTrackingUpdates = [
    { status: "Arrived at Local Courier Facility", location: "Customer's City" },
    { status: "Out for Delivery", location: "Customer's City" },
    { status: "Delivered Successfully", location: "Customer's Address" },
];

export const initialMessageTemplates: MessageTemplate[] = [
  {
    id: 'tmpl-1',
    name: 'Standard Order Confirmation',
    content: 'Hi [CustomerName], thank you for your order #[OrderID]! We\'ve received it and will start processing it shortly. We\'ll notify you once it ships.',
    category: 'Order Status',
  },
  {
    id: 'tmpl-2',
    name: 'Shipment Notification',
    content: 'Great news, [CustomerName]! Your order #[OrderID] has been shipped. You can track it with this number: [TrackingNumber]. Tracking URL: [TrackingURL]',
    category: 'Order Status',
  },
  {
    id: 'tmpl-3',
    name: 'Order Canceled',
    content: 'Hi [CustomerName], your order #[OrderID] has been canceled as requested. If you have any questions, please reply to this message.',
    category: 'Order Status',
  },
  {
    id: 'tmpl-4',
    name: 'Delivery Feedback Request',
    content: 'Hi [CustomerName], we see that your order #[OrderID] has been delivered. We hope you love your [ProductName]! We\'d appreciate it if you could leave a review.',
    category: 'Post-Purchase',
  },
];