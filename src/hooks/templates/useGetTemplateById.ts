import { useQuery } from '@tanstack/react-query';
import { getTemplateById } from '../../api/templateAPI';

export function useGetTemplateById(templateId?: string, userId?: string) {
  return useQuery({
    queryKey: ['templateById', templateId, userId],
    queryFn: () => getTemplateById(templateId as string, userId),
    enabled: !!templateId && !!userId,
  });
}
