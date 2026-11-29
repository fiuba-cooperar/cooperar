import { useGetOrganizationActivity } from '@/api/generated/cooperative-activity/cooperative-activity';

/** The periods the panel offers, in days, today included. */
export const ACTIVITY_PERIODS = [7, 30] as const;
export type ActivityPeriod = (typeof ACTIVITY_PERIODS)[number];

/** The visits and inquiries of the organization in the last `days` days. */
export function useActivity(organizationId: string, days: ActivityPeriod) {
  return useGetOrganizationActivity(
    organizationId,
    { days },
    {
      query: {
        select: (response) => {
          const httpStatus: number = response.status;
          if (httpStatus !== 200) throw new Error(`Unexpected status ${String(httpStatus)}`);
          return response.data;
        },
      },
    },
  );
}
