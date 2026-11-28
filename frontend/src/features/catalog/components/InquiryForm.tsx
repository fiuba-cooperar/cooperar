import { Alert, Button, Group, NumberInput, Stack, Text, Textarea, TextInput } from '@mantine/core';
import { IconAlertCircle, IconCircleCheck } from '@tabler/icons-react';
import { useId, useState, type SyntheticEvent } from 'react';
import { AppModal } from '@/components/AppModal';
import { CharacterCount } from '@/components/form/CharacterCount';
import { LabelWithHint } from '@/components/form/LabelWithHint';
import { PhoneField } from '@/components/form/PhoneField';
import { joinPhone, phoneProblem, type PhoneParts } from '@/components/form/phone';
import { hasErrors, type FormErrors } from '@/features/organizations/registrationForm';
import { InquiryError, useSendInquiry, useSendOrganizationInquiry } from '../api/useSendInquiry';

interface InquiryFormState {
  senderName: string;
  senderEmail: string;
  senderPhone: PhoneParts;
  quantity: number | string;
  message: string;
}

const EMPTY_FORM: InquiryFormState = {
  senderName: '',
  senderEmail: '',
  senderPhone: { areaCode: '', number: '' },
  quantity: '',
  message: '',
};

const MAX_NAME = 100;
const MAX_EMAIL = 200;
const PHONE_HINT = 'Escribilo sin el 0 ni el 15 de celular.';
// The same check as the email of the profile of an organization.
const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_MESSAGE = 2000;
const MAX_QUANTITY = 1_000_000;

const FORM_ERRORS: Record<Exclude<InquiryError['reason'], 'not-found'>, string> = {
  invalid: 'Algunos datos no son válidos. Revisalos e intentá de nuevo.',
  'rate-limited':
    'Se alcanzó el límite de consultas enviadas desde esta conexión. Podrá intentarse nuevamente más tarde.',
  unavailable:
    'No fue posible enviar la consulta por un problema de conexión. Intentá de nuevo en unos minutos.',
};

const PRODUCT_NOT_FOUND =
  'El producto ya no está disponible, por lo que no es posible enviar la consulta.';
const ORGANIZATION_NOT_FOUND =
  'La entidad ya no está disponible, por lo que no es posible enviar la consulta.';

/** What the inquiry is about: a product, or the organization in general (from its profile, with no quantity). */
export type InquiryTarget =
  | {
      productId: string;
      /** Services have no quantity to ask for. */
      isService: boolean;
    }
  | { organization: { slug: string; name: string } };

function validate(form: InquiryFormState, withQuantity: boolean): FormErrors<InquiryFormState> {
  const errors: FormErrors<InquiryFormState> = {};
  if (!form.senderName.trim()) errors.senderName = 'Ingresá tu nombre.';
  const email = form.senderEmail.trim();
  if (!email) errors.senderEmail = 'Ingresá tu email para que la cooperativa pueda responderte.';
  else if (!EMAIL_FORMAT.test(email))
    errors.senderEmail = 'Revisá el email, por ejemplo contacto@cooperativa.org.';
  const phone = phoneProblem(form.senderPhone);
  if (phone) errors.senderPhone = phone;
  if (
    withQuantity &&
    form.quantity !== '' &&
    (typeof form.quantity !== 'number' || form.quantity < 1)
  )
    errors.quantity = 'La cantidad tiene que ser un número mayor a cero.';
  if (!form.message.trim()) errors.message = 'Escribí el mensaje para la cooperativa.';
  return errors;
}

/**
 * The dialog with the form to ask an organization, without an account: about a product, or in general from its
 * profile.
 */
export function InquiryForm({
  opened,
  onClose,
  ...target
}: InquiryTarget & {
  opened: boolean;
  onClose: () => void;
}) {
  const aboutProduct = 'productId' in target;
  // Without a product there is nothing to count.
  const withQuantity = aboutProduct && !target.isService;
  const sendAboutProduct = useSendInquiry();
  const sendToOrganization = useSendOrganizationInquiry();
  const isPending = sendAboutProduct.isPending || sendToOrganization.isPending;
  const recipient = 'organization' in target ? target.organization.name : 'la cooperativa';
  const phoneId = useId();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors<InquiryFormState>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  function update<K extends keyof InquiryFormState>(field: K, value: InquiryFormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validate(form, withQuantity);
    setErrors(found);
    if (hasErrors(found)) return;

    setFormError(null);
    const phone = joinPhone(form.senderPhone);
    const inquiry = {
      senderName: form.senderName.trim(),
      senderEmail: form.senderEmail.trim(),
      ...(phone && { senderPhone: phone }),
      message: form.message.trim(),
    };
    try {
      if ('productId' in target) {
        await sendAboutProduct.mutateAsync({
          productId: target.productId,
          inquiry: {
            ...inquiry,
            ...(withQuantity && typeof form.quantity === 'number' && { quantity: form.quantity }),
          },
        });
      } else {
        await sendToOrganization.mutateAsync({ slug: target.organization.slug, inquiry });
      }
    } catch (caught) {
      const error = caught instanceof InquiryError ? caught : new InquiryError('unavailable');
      setFormError(
        error.reason === 'not-found'
          ? aboutProduct
            ? PRODUCT_NOT_FOUND
            : ORGANIZATION_NOT_FOUND
          : FORM_ERRORS[error.reason],
      );
      return;
    }
    setSent(true);
  }

  return (
    <AppModal
      opened={opened}
      onClose={onClose}
      title={
        'organization' in target
          ? `Contactar a ${target.organization.name}`
          : 'Formulario de contacto'
      }
      closeButtonProps={{ 'aria-label': 'Cerrar el formulario' }}
      size="lg"
    >
      <Stack gap={16}>
        {sent ? (
          <Alert
            role="status"
            color="green"
            icon={<IconCircleCheck aria-hidden />}
            title="Consulta enviada"
          >
            Se registró tu consulta y fue derivada a {recipient}, que responderá por el medio de
            contacto indicado.
          </Alert>
        ) : (
          <form onSubmit={(event) => void handleSubmit(event)} noValidate>
            <Stack gap="md">
              <Text fz={14} c="dimmed">
                {'organization' in target
                  ? `La consulta llega a ${target.organization.name}. El contacto indicado solo lo ve esa entidad.`
                  : 'El contacto indicado solo lo ve la cooperativa.'}
              </Text>
              <TextInput
                label="Nombre"
                required
                maxLength={MAX_NAME}
                autoComplete="name"
                value={form.senderName}
                error={errors.senderName}
                onChange={(event) => {
                  update('senderName', event.currentTarget.value);
                }}
              />
              <TextInput
                label="Email"
                required
                type="email"
                autoComplete="email"
                maxLength={MAX_EMAIL}
                value={form.senderEmail}
                error={errors.senderEmail}
                onChange={(event) => {
                  update('senderEmail', event.currentTarget.value);
                }}
              />
              <div>
                <LabelWithHint htmlFor={phoneId} label="Teléfono (opcional)" hint={PHONE_HINT} />
                <PhoneField
                  id={phoneId}
                  label="Característica del teléfono"
                  autoComplete="tel-national"
                  description={PHONE_HINT}
                  value={form.senderPhone}
                  error={errors.senderPhone}
                  onChange={(phone) => {
                    update('senderPhone', phone);
                  }}
                />
              </div>
              {withQuantity && (
                <NumberInput
                  label="Cantidad (opcional)"
                  min={1}
                  max={MAX_QUANTITY}
                  allowDecimal={false}
                  allowNegative={false}
                  value={form.quantity}
                  error={errors.quantity}
                  onChange={(value) => {
                    update('quantity', value);
                  }}
                />
              )}
              <Textarea
                label="Mensaje"
                required
                rows={4}
                maxLength={MAX_MESSAGE}
                value={form.message}
                error={errors.message}
                onChange={(event) => {
                  update('message', event.currentTarget.value);
                }}
              />
              <Group justify="flex-end" mt={-12}>
                <CharacterCount length={form.message.length} max={MAX_MESSAGE} />
              </Group>
              {formError && (
                <Alert role="alert" color="red" icon={<IconAlertCircle aria-hidden />}>
                  {formError}
                </Alert>
              )}
              <Button type="submit" h={48} loading={isPending} style={{ alignSelf: 'flex-start' }}>
                Enviar consulta
              </Button>
            </Stack>
          </form>
        )}
      </Stack>
    </AppModal>
  );
}
