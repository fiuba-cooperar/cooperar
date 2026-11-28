import { useMutation } from '@tanstack/react-query';
import { sendInquiry, sendOrganizationInquiry } from '@/api/generated/inquiries/inquiries';
import type {
  InquiryReceiptResponse,
  InquiryRequest,
  OrganizationInquiryRequest,
} from '@/api/generated/model';

/**
 * Why an inquiry was not sent: the data was refused, the visitor sent too many, the product or the organization is
 * gone, or no answer.
 */
export class InquiryError extends Error {
  readonly reason: 'invalid' | 'rate-limited' | 'not-found' | 'unavailable';

  constructor(reason: InquiryError['reason']) {
    super(reason);
    this.reason = reason;
  }
}

async function receiptOf(
  request: () => Promise<{ status: number; data: unknown }>,
): Promise<InquiryReceiptResponse> {
  let response;
  try {
    response = await request();
  } catch {
    throw new InquiryError('unavailable');
  }
  if (response.status === 201) return response.data as InquiryReceiptResponse;
  if (response.status === 400) throw new InquiryError('invalid');
  if (response.status === 404) throw new InquiryError('not-found');
  if (response.status === 429) throw new InquiryError('rate-limited');
  throw new InquiryError('unavailable');
}

/** Sends an inquiry about a product, without an account; rejects with an {@link InquiryError}. */
export function useSendInquiry() {
  return useMutation({
    mutationFn: ({ productId, inquiry }: { productId: string; inquiry: InquiryRequest }) =>
      receiptOf(() => sendInquiry(productId, inquiry)),
  });
}

/**
 * Sends a general inquiry to an organization, not about a product, without an account; rejects with an
 * {@link InquiryError}.
 */
export function useSendOrganizationInquiry() {
  return useMutation({
    mutationFn: ({ slug, inquiry }: { slug: string; inquiry: OrganizationInquiryRequest }) =>
      receiptOf(() => sendOrganizationInquiry(slug, inquiry)),
  });
}
