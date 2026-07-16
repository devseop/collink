import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteTemplateById } from '../../api/templateAPI';

type DeleteTemplatePayload = {
  userId: string;
  templateId: string;
};

export function useDeleteTemplateById() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, templateId }: DeleteTemplatePayload) =>
      deleteTemplateById(userId, templateId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templatesByUser'] });
    },
  });
}
