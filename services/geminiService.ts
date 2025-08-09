import { GoogleGenAI } from "@google/genai";
import { Order, OrderStatus, LogEntry } from "../types";

// IMPORTANT: In a real application, you must handle the API key securely.
// This example assumes the API key is set in an environment variable.
const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  console.warn("API_KEY environment variable not set. AI features will be disabled.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });

const getOrderStatusContext = (status: OrderStatus): string => {
    switch (status) {
        case OrderStatus.Created:
            return "The order has just been placed. The message should be a confirmation of receipt and say that it's being processed.";
        case OrderStatus.Confirmed:
            return "The order has been confirmed and is being prepared for shipment. The tone should be reassuring.";
        case OrderStatus.Dispatched:
            return "The order has been shipped. The message should sound exciting and perhaps mention that tracking information will follow.";
        case OrderStatus.Canceled:
            return "The order has been canceled. The tone should be apologetic but clear.";
        case OrderStatus.Delivered:
            return "The order has been delivered. The tone should be happy and ask for feedback or a review.";
        default:
            return "There is an update on the order status.";
    }
}

export const generateMessage = async (
    customerName: string,
    orderId: string,
    orderStatus: OrderStatus
): Promise<string> => {
    if (!API_KEY) {
        return `Hello ${customerName}, this is an update on your order ${orderId}. The current status is: ${orderStatus}. (AI is disabled)`;
    }

    const context = getOrderStatusContext(orderStatus);
    const prompt = `
        You are a friendly and helpful customer service assistant for an e-commerce store.
        Your task is to write a short, friendly, and professional SMS message to a customer.
        The message must be concise and clear. Do not use emojis unless it fits the context well.

        Customer Name: ${customerName}
        Order ID: ${orderId}
        Event: ${context}

        Based on this information, generate the message content only. Do not include "Hi [Customer Name]," as it will be added automatically. Start the message directly.
        Example for 'dispatched': 'Great news! Your order #${orderId} is on its way. You'll receive tracking info soon!'
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                temperature: 0.7,
                topP: 1,
                topK: 32,
                maxOutputTokens: 100,
            }
        });
        
        return response.text.trim();
    } catch (error) {
        console.error("Error generating content with Gemini:", error);
        throw new Error("Failed to communicate with the AI model.");
    }
};


export const generateWebhookTemplate = async (webhookName: string): Promise<string> => {
     if (!API_KEY) {
        return `Hello [CustomerName], your order [OrderID] has an update regarding: ${webhookName}. (AI is disabled)`;
    }
    const prompt = `
        You are an expert in e-commerce communications.
        Your task is to create a generic, reusable SMS message template for a Shopify webhook trigger.
        The message should be professional and clear.
        It MUST include placeholders like [CustomerName], [OrderID], and other relevant placeholders like [TrackingNumber] or [ProductName] if applicable to the context.
        
        Webhook Trigger Name: "${webhookName}"

        Generate the message template content only.
        Example for 'Order Fulfillment': 'Hi [CustomerName], great news! Your order [OrderID] has been fulfilled and is on its way. You can track it using this number: [TrackingNumber].'
        Example for 'Order Canceled': 'Hi [CustomerName], we've unfortunately had to cancel your order [OrderID]. A full refund has been processed. We apologize for any inconvenience.'
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                temperature: 0.5,
                topP: 1,
                topK: 32,
                maxOutputTokens: 120,
            }
        });
        return response.text.trim();
    } catch (error) {
        console.error("Error generating webhook template with Gemini:", error);
        throw new Error("Failed to communicate with the AI model.");
    }
};

export const analyzeLogs = async (logs: LogEntry[]): Promise<string> => {
    if (!API_KEY) {
        return "Log analysis is disabled because the API key is not configured.";
    }
    if (logs.length === 0) {
        return "There are no logs to analyze.";
    }

    const formattedLogs = logs.map(log => `${log.timestamp} [${log.level.toUpperCase()}] ${log.message} ${log.details ? JSON.stringify(log.details) : ''}`).join('\n');

    const prompt = `
        You are a senior DevOps engineer analyzing application logs.
        Below is a list of logs from an e-commerce webhook monitoring application.
        Your task is to:
        1.  Identify any critical errors or recurring warnings.
        2.  Detect any notable patterns (e.g., high latency, repeated failures for a specific order).
        3.  Provide a concise summary of the overall system health based on these logs.
        4.  Suggest 1-2 concrete recommendations for investigation.

        Present your analysis in clear, well-formatted markdown.

        Logs:
        ---
        ${formattedLogs}
        ---
    `;
    
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                temperature: 0.3,
                maxOutputTokens: 500,
            }
        });
        return response.text.trim();
    } catch (error) {
        console.error("Error analyzing logs with Gemini:", error);
        throw new Error("Failed to communicate with the AI model for log analysis.");
    }
};

export const suggestReply = async (order: Order): Promise<string> => {
    if (!API_KEY) {
        return `Regarding your order ${order.id}, please let us know how we can help. (AI is disabled)`;
    }

    const formattedHistory = order.messageHistory.map(h => `- [${h.timestamp}] Status: ${h.status}, Template: ${h.template}${h.error ? `, Error: ${h.error}`: ''}`).join('\n');

    const prompt = `
        You are a customer service agent for an e-commerce store.
        A customer needs a reply regarding their order.
        Based on the order details and the message history below, suggest a concise, helpful, and professional SMS message to send to the customer.
        Do not greet the customer (e.g., "Hi [CustomerName]"); start the reply directly.
        The goal is to provide an update or resolve a potential issue based on the context.

        Order Details:
        - ID: ${order.id}
        - Customer: ${order.customer.name}
        - Current Status: ${order.status}
        - Last Message Status: ${order.messageStatus}
        - Tracking Number: ${order.trackingNumber || 'Not available'}

        Message History:
        ${formattedHistory || 'No previous messages.'}

        Generate the suggested message content only.
    `;
    
     try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                temperature: 0.8,
                maxOutputTokens: 150,
            }
        });
        return response.text.trim();
    } catch (error) {
        console.error("Error suggesting reply with Gemini:", error);
        throw new Error("Failed to communicate with the AI model for reply suggestion.");
    }
};
