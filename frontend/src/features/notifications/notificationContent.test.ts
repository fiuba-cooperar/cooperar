import { describe, expect, it } from 'vitest';
import { NotificationType } from '@/api/generated/model';
import { notificationContent } from './notificationContent';

describe('notificationContent', () => {
  const inquiry = {
    id: 'n1',
    type: NotificationType.INQUIRY_RECEIVED,
    subject: 'Remera de algodón',
    organizationId: 'c1',
    inquiryId: 'i1',
    createdAt: '2026-11-20T15:00:00Z',
  };

  it('links a new inquiry to it in the panel of its organization', () => {
    expect(notificationContent(inquiry, [{ id: 'c1', slug: 'la-litoralena' }])).toMatchObject({
      title: 'Nueva consulta sobre «Remera de algodón»',
      actionLabel: 'Ver consulta',
      to: '/cooperative/la-litoralena/inquiries/i1',
    });
  });

  it('falls back to the panel when the organization is no longer the account’s', () => {
    expect(notificationContent(inquiry, []).to).toBe('/cooperative');
  });

  it('names the organization the inquiry is for', () => {
    expect(
      notificationContent({ ...inquiry, organizationName: 'La Textil' }, [
        { id: 'c1', slug: 'la-textil' },
      ]).title,
    ).toBe('Nueva consulta para La Textil sobre «Remera de algodón»');
  });

  it('says a general inquiry is not about a product', () => {
    const general = {
      id: 'n2',
      type: NotificationType.INQUIRY_RECEIVED,
      organizationId: 'c1',
      inquiryId: 'i2',
    };
    expect(notificationContent({ ...general, organizationName: 'La Textil' }).title).toBe(
      'Nueva consulta para La Textil',
    );
    expect(notificationContent(general).title).toBe('Nueva consulta');
  });

  it('names the organization from the account when an older notice has no name', () => {
    expect(
      notificationContent(inquiry, [{ id: 'c1', slug: 'la-litoralena', name: 'La Litoraleña' }])
        .title,
    ).toBe('Nueva consulta para La Litoraleña sobre «Remera de algodón»');
  });
});
