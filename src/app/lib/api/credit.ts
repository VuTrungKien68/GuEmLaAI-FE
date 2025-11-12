/**
 * Credit and Payment API Functions
 * 
 * Handles all credit balance, transactions, and payment operations
 */

import { API_ENDPOINTS, getAuthHeaders } from './config';
import {
  CreditBalance,
  CreditTransaction,
  UseCreditRequest,
  Payment,
  PaymentRequest,
  CreatePaymentResult,
} from '../../types/credit';

/**
 * Get user's current credit balance
 */
export const getCreditBalance = async (token: string): Promise<CreditBalance> => {
  const response = await fetch(API_ENDPOINTS.CREDIT.GET_BALANCE, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  if (!response.ok) {
    throw new Error('Failed to fetch credit balance');
  }

  return response.json();
};

/**
 * Get user's credit transaction history
 */
export const getCreditHistory = async (
  token: string,
  limit?: number
): Promise<CreditTransaction[]> => {
  const url = limit
    ? `${API_ENDPOINTS.CREDIT.GET_HISTORY}?limit=${limit}`
    : API_ENDPOINTS.CREDIT.GET_HISTORY;

  const response = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  if (!response.ok) {
    throw new Error('Failed to fetch credit history');
  }

  return response.json();
};

/**
 * Use credits for a service
 */
export const useCredits = async (
  token: string,
  request: UseCreditRequest
): Promise<{ success: boolean; newBalance: number; message: string }> => {
  const response = await fetch(API_ENDPOINTS.CREDIT.USE_CREDITS, {
    method: 'POST',
    headers: getAuthHeaders(token),
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to use credits');
  }

  return response.json();
};

/**
 * Create a payment link for credit purchase
 * Note: userId is passed as query parameter to match backend controller signature
 */
export const createPaymentLink = async (
  token: string,
  userId: number,
  paymentRequest: PaymentRequest
): Promise<CreatePaymentResult> => {
  const response = await fetch(API_ENDPOINTS.PAYMENT.CREATE_PAYMENT_LINK(userId), {
    method: 'POST',
    headers: getAuthHeaders(token),
    body: JSON.stringify(paymentRequest),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to create payment link');
  }

  return response.json();
};

/**
 * Process payment return from PayOS
 * This must be called to update payment status and award credits
 */
export const processPaymentReturn = async (
  token: string,
  queryParams: URLSearchParams
): Promise<{ success: boolean; message: string }> => {
  const response = await fetch(
    `${API_ENDPOINTS.PAYMENT.PROCESS_RETURN}?${queryParams.toString()}`,
    {
      method: 'GET',
      headers: getAuthHeaders(token),
    }
  );

  if (!response.ok) {
    throw new Error('Failed to process payment');
  }

  return response.json();
};

/**
 * Get payment information by order code
 */
export const getPaymentInfo = async (
  token: string,
  orderCode: number
): Promise<unknown> => {
  const response = await fetch(API_ENDPOINTS.PAYMENT.GET_PAYMENT_INFO(orderCode), {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  if (!response.ok) {
    throw new Error('Failed to fetch payment information');
  }

  return response.json();
};

/**
 * Get user's payment history
 */
export const getUserPayments = async (
  token: string,
  userId: number,
  status?: string
): Promise<Payment[]> => {
  const response = await fetch(API_ENDPOINTS.PAYMENT.GET_PAYMENTS(userId, status), {
    method: 'GET',
    headers: getAuthHeaders(token),
  });

  if (!response.ok) {
    throw new Error('Failed to fetch payment history');
  }

  return response.json();
};

/**
 * Helper: Calculate credits from VND amount
 * Default: 5000 VND = 1 credit
 */
export const calculateCreditsFromAmount = (amountVND: number, vndPerCredit: number = 5000): number => {
  return Math.floor(amountVND / vndPerCredit);
};

/**
 * Helper: Calculate VND amount from credits
 * Default: 1 credit = 5000 VND
 */
export const calculateAmountFromCredits = (credits: number, vndPerCredit: number = 5000): number => {
  return credits * vndPerCredit;
};
