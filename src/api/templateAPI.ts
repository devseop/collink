import { supabase } from '../lib/supabaseClient';
import type { DefaultTemplate, TemplateItem, Category, UserTemplate } from '../types/templates';

type DefaultTemplateRow = {
  id: string;
  category: DefaultTemplate['category'];
  thumbnail_url: string | null;
  background_image_url: string | null;
  background_color: string | null;
  is_background_colored: boolean | null;
  items: DefaultTemplate['items'];
  animation_type?: 'default' | 'spread' | 'collage' | null;
  canvas_width?: number | null;
  canvas_height?: number | null;
};

export async function getDefaultTemplates(): Promise<DefaultTemplate[]> {
  const { data, error } = await supabase
    .from('default_templates')
    .select('*');

  if (error) {
    throw new Error(`Failed to fetch default templates: ${error?.message ?? 'Unknown error'}`);
  }

  return (data ?? []).map((template: DefaultTemplateRow) => ({
    id: template.id,
    category: template.category,
    thumbnailUrl: template.thumbnail_url ?? undefined,
    backgroundImageUrl: template.background_image_url ?? undefined,
    isBackgroundColored: template.is_background_colored ?? undefined,
    backgroundColor: template.background_color ?? undefined,
    items: template.items ?? undefined,
    animationType: template.animation_type ?? 'default',
    canvasWidth: template.canvas_width ?? undefined,
    canvasHeight: template.canvas_height ?? undefined,
  }));
}

type CustomTemplateRow = {
  id: string;
  user_id: string;
  background_image_url: string | null;
  background_color: string | null;
  is_background_colored: boolean | null;
  template_thumbnail?: string | null;
  created_at?: string;
  updated_at?: string;
  is_published?: boolean | null;
  category?: Category | null;
  animation_type?: 'default' | 'spread' | 'collage' | null;
  canvas_width?: number | null;
  canvas_height?: number | null;
};

type CustomTemplateItemRow = {
  id: string;
  template_id: string;
  type: 'image' | 'text';
  pos_x: number;
  pos_y: number;
  rotation?: number | null;
  z_index?: number | null;
  order_index?: number | null;
  image_url?: string | null;
  width?: number | null;
  height?: number | null;
  scale_percent?: number | null;
  text_content?: string | null;
  font_size?: number | null;
  font_weight?: number | null;
  font_family?: string | null;
  font_color?: string | null;
  link_url?: string | null;
  link_description?: string | null;
  has_link?: boolean | null;
  text_decoration?: string | null;
};

export type CustomTemplatePayload = {
  userId: string;
  backgroundImageUrl?: string;
  backgroundColor?: string;
  isBackgroundColored?: boolean;
  thumbnailUrl?: string;
  items: TemplateItem[];
  customTemplateId: string;
  isPublished?: boolean;
  sourceTemplateId?: string | null;
  category?: Category | null;
  animationType?: 'default' | 'spread' | 'collage';
  canvasWidth?: number;
  canvasHeight?: number;
};

export type UpdateCustomTemplatePayload = {
  userId: string;
  templateId: string;
  backgroundImageUrl?: string;
  backgroundColor?: string;
  isBackgroundColored?: boolean;
  thumbnailUrl?: string;
  items: TemplateItem[];
  isPublished?: boolean;
  category?: Category | null;
  animationType?: 'default' | 'spread' | 'collage';
  canvasWidth?: number;
  canvasHeight?: number;
};

const getTextDecorationValue = (options?: { underline?: boolean; strikethrough?: boolean }) => {
  const parts = [];
  if (options?.underline) parts.push('underline');
  if (options?.strikethrough) parts.push('line-through');
  return parts.join(' ') || null;
};

const mapTemplateItemToRow = (templateId: string, item: TemplateItem, index: number) => ({
  template_id: templateId,
  type: item.imageUrl ? 'image' : 'text',
  pos_x: item.coordinates?.x ?? 0,
  pos_y: item.coordinates?.y ?? 0,
  rotation: item.rotation ?? 0,
  order_index: item.index ?? index,
  image_url: item.imageUrl ?? null,
  width: item.size?.width ?? null,
  height: item.size?.height ?? null,
  scale_percent: item.scalePercent ?? null,
  text_content: item.text ?? null,
  font_size: item.font?.size ?? null,
  font_weight: item.font?.weight ?? null,
  font_family: item.font?.family ?? null,
  font_color: item.font?.color ?? null,
  link_url: item.linkUrl ?? null,
  link_description: item.linkDescription ?? null,
  has_link: item.hasLink ?? null,
  text_decoration: getTextDecorationValue({
    underline: item.font?.decoration?.includes('underline'),
    strikethrough: item.font?.decoration?.includes('line-through'),
  }),
});

const mapExistingTemplateItemToRow = (item: CustomTemplateItemRow) => ({
  id: item.id,
  template_id: item.template_id,
  type: item.type,
  pos_x: item.pos_x ?? 0,
  pos_y: item.pos_y ?? 0,
  rotation: item.rotation ?? 0,
  z_index: item.z_index ?? null,
  order_index: item.order_index ?? null,
  image_url: item.image_url ?? null,
  width: item.width ?? null,
  height: item.height ?? null,
  scale_percent: item.scale_percent ?? null,
  text_content: item.text_content ?? null,
  font_size: item.font_size ?? null,
  font_weight: item.font_weight ?? null,
  font_family: item.font_family ?? null,
  font_color: item.font_color ?? null,
  link_url: item.link_url ?? null,
  link_description: item.link_description ?? null,
  has_link: item.has_link ?? null,
  text_decoration: item.text_decoration ?? null,
});

const restoreCustomTemplateMetadata = async (template: CustomTemplateRow) =>
  supabase
    .from('custom_templates')
    .update({
      background_image_url: template.background_image_url ?? null,
      background_color: template.background_color ?? null,
      is_background_colored: template.is_background_colored ?? false,
      template_thumbnail: template.template_thumbnail ?? null,
      is_published: template.is_published ?? false,
      category: template.category ?? null,
      animation_type: template.animation_type ?? 'default',
      canvas_width: template.canvas_width ?? null,
      canvas_height: template.canvas_height ?? null,
    })
    .eq('id', template.id)
    .eq('user_id', template.user_id);

export async function createCustomTemplate(payload: CustomTemplatePayload) {
  const { data, error } = await supabase
    .from('custom_templates')
    .insert({
      user_id: payload.userId,
      id: payload.customTemplateId,
      source_template_id: payload.sourceTemplateId ?? null,
      background_image_url: payload.backgroundImageUrl ?? null,
      background_color: payload.backgroundColor ?? null,
      is_background_colored: payload.isBackgroundColored ?? false,
      template_thumbnail: payload.thumbnailUrl ?? null,
      is_published: false,
      category: payload.category ?? null,
      animation_type: payload.animationType ?? 'default',
      canvas_width: payload.canvasWidth ?? null,
      canvas_height: payload.canvasHeight ?? null,
    })
    .select('id')
    .single();

  if (error) {
    throw new Error(`Failed to create custom template: ${error?.message ?? 'Unknown error'}`);
  }

  if (payload.items?.length) {
    const itemsToInsert = payload.items.map((item, index) =>
      mapTemplateItemToRow(payload.customTemplateId, item, index)
    );

    const { error: insertItemsError } = await supabase
      .from('custom_template_items')
      .insert(itemsToInsert);

    if (insertItemsError) {
      await supabase
        .from('custom_templates')
        .delete()
        .eq('id', payload.customTemplateId)
        .eq('user_id', payload.userId);
      throw new Error(`Failed to create custom template items: ${insertItemsError?.message ?? 'Unknown error'}`);
    }
  }

  if (payload.isPublished === true) {
    const { error: publishError } = await supabase
      .from('custom_templates')
      .update({ is_published: true })
      .eq('id', payload.customTemplateId)
      .eq('user_id', payload.userId);

    if (publishError) {
      throw new Error(`Failed to publish custom template: ${publishError?.message ?? 'Unknown error'}`);
    }

    const { error: unpublishError } = await supabase
      .from('custom_templates')
      .update({ is_published: false })
      .eq('user_id', payload.userId)
      .neq('id', payload.customTemplateId);

    if (unpublishError) {
      throw new Error(`Failed to unpublish previous templates: ${unpublishError?.message ?? 'Unknown error'}`);
    }
  }

  return data;
}

export async function updateCustomTemplate(payload: UpdateCustomTemplatePayload) {
  const { data: template, error: templateError } = await supabase
    .from('custom_templates')
    .select('id, user_id, background_image_url, background_color, is_background_colored, template_thumbnail, is_published, category, animation_type, canvas_width, canvas_height')
    .eq('id', payload.templateId)
    .eq('user_id', payload.userId)
    .maybeSingle<CustomTemplateRow>();

  if (templateError) {
    throw new Error(`Failed to find template: ${templateError?.message ?? 'Unknown error'}`);
  }

  if (!template) {
    throw new Error('수정할 템플릿을 찾을 수 없습니다.');
  }

  const { data: previousItems, error: previousItemsError } = await supabase
    .from('custom_template_items')
    .select('*')
    .eq('template_id', payload.templateId)
    .order('order_index', { ascending: true })
    .returns<CustomTemplateItemRow[]>();

  if (previousItemsError) {
    throw new Error(`Failed to fetch previous template items: ${previousItemsError?.message ?? 'Unknown error'}`);
  }

  const { error } = await supabase
    .from('custom_templates')
    .update({
      background_image_url: payload.backgroundImageUrl ?? null,
      background_color: payload.backgroundColor ?? null,
      is_background_colored: payload.isBackgroundColored ?? false,
      template_thumbnail: payload.thumbnailUrl ?? null,
      is_published: payload.isPublished ?? false,
      category: payload.category ?? null,
      animation_type: payload.animationType ?? 'default',
      canvas_width: payload.canvasWidth ?? null,
      canvas_height: payload.canvasHeight ?? null,
    })
    .eq('id', payload.templateId)
    .eq('user_id', payload.userId);

  if (error) {
    throw new Error(`Failed to update custom template: ${error?.message ?? 'Unknown error'}`);
  }

  const { error: deleteItemsError } = await supabase
    .from('custom_template_items')
    .delete()
    .eq('template_id', payload.templateId);

  if (deleteItemsError) {
    const { error: restoreMetadataError } = await restoreCustomTemplateMetadata(template);
    if (restoreMetadataError) {
      throw new Error(
        `Failed to delete template items and restore template metadata: ${deleteItemsError.message}; restore failed: ${restoreMetadataError.message}`
      );
    }
    throw new Error(`Failed to delete template items: ${deleteItemsError?.message ?? 'Unknown error'}`);
  }

  if (payload.items?.length) {
    const itemsToInsert = payload.items.map((item, index) =>
      mapTemplateItemToRow(payload.templateId, item, index)
    );

    const { error: insertItemsError } = await supabase
      .from('custom_template_items')
      .insert(itemsToInsert);

    if (insertItemsError) {
      const restoreErrors: string[] = [];
      const { error: restoreMetadataError } = await restoreCustomTemplateMetadata(template);
      if (restoreMetadataError) {
        restoreErrors.push(`metadata restore failed: ${restoreMetadataError.message}`);
      }

      if (previousItems?.length) {
        const { error: restoreItemsError } = await supabase
          .from('custom_template_items')
          .insert(previousItems.map(mapExistingTemplateItemToRow));

        if (restoreItemsError) {
          restoreErrors.push(`items restore failed: ${restoreItemsError.message}`);
        }
      }

      if (restoreErrors.length > 0) {
        throw new Error(
          `Failed to update template items and fully restore previous state: ${insertItemsError.message}; ${restoreErrors.join('; ')}`
        );
      }

      throw new Error(`Failed to update template items: ${insertItemsError?.message ?? 'Unknown error'}`);
    }
  }
}

export type PublicTemplate = {
  id: string;
  userId: string;
  backgroundImageUrl?: string;
  backgroundColor?: string;
  isBackgroundColored?: boolean;
  thumbnailUrl?: string;
  items: TemplateItem[];
  isPublished?: boolean;
  category?: Category | null;
  animationType?: 'default' | 'spread' | 'collage';
  canvasWidth?: number;
  canvasHeight?: number;
};

export type UserTemplateSummary = {
  id: string;
  userId: string;
  backgroundImageUrl?: string;
  backgroundColor?: string;
  isBackgroundColored?: boolean;
  thumbnailUrl?: string;
  isPublished?: boolean;
  category?: Category | null;
  animationType?: 'default' | 'spread' | 'collage';
  canvasWidth?: number;
  canvasHeight?: number;
  createdAt?: string;
};

export async function getPublishedTemplateByUser(
  userId: string
): Promise<PublicTemplate | null> {
  const { data, error } = await supabase
    .from('custom_templates')
    .select('id, user_id, background_image_url, background_color, is_background_colored, template_thumbnail, is_published, category, animation_type, canvas_width, canvas_height, updated_at')
    .eq('user_id', userId)
    .eq('is_published', true)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle<CustomTemplateRow>();

  if (error) {
    throw new Error(`Failed to fetch custom template: ${error?.message ?? 'Unknown error'}`);
  }

  if (!data) {
    return null;
  }

  const { data: itemsData, error: itemsError } = await supabase
    .from('custom_template_items')
    .select('*')
    .eq('template_id', data.id)
    .order('order_index', { ascending: true });

  if (itemsError) {
    throw new Error(`Failed to fetch template items: ${itemsError?.message ?? 'Unknown error'}`);
  }

  const items: TemplateItem[] = (itemsData ?? []).map((item: CustomTemplateItemRow) => ({
    imageUrl: item.image_url ?? undefined,
    text: item.text_content ?? undefined,
    hasLink: item.has_link ?? undefined,
    linkUrl: item.link_url ?? undefined,
    linkDescription: item.link_description ?? undefined,
    index: item.order_index ?? undefined,
    coordinates: { x: item.pos_x ?? 0, y: item.pos_y ?? 0 },
    size:
      item.width != null && item.height != null
        ? {
            width: item.width,
            height: item.height,
          }
        : undefined,
    scalePercent: item.scale_percent ?? undefined,
    font: item.type === 'text'
      ? {
          size: item.font_size ?? 18,
          weight: item.font_weight ?? 600,
          color: item.font_color ?? '#000000',
          family: item.font_family ?? 'classic',
          decoration: item.text_decoration as
            | 'underline'
            | 'line-through'
            | 'none'
            | 'underline line-through'
            | undefined,
        }
      : undefined,
    rotation: item.rotation ?? 0,
  }));

  return {
    id: data.id,
    userId: data.user_id,
    backgroundImageUrl: data.background_image_url ?? undefined,
    backgroundColor: data.background_color ?? undefined,
    isBackgroundColored: data.is_background_colored ?? undefined,
    thumbnailUrl: data.template_thumbnail ?? undefined,
    animationType: data.animation_type ?? 'default',
    items,
    isPublished: data.is_published ?? undefined,
    category: data.category ?? undefined,
    canvasWidth: data.canvas_width ?? undefined,
    canvasHeight: data.canvas_height ?? undefined,
  };
}

export async function getTemplateById(templateId: string, userId?: string): Promise<UserTemplate | null> {
  let query = supabase
    .from('custom_templates')
    .select('id, user_id, background_image_url, background_color, is_background_colored, template_thumbnail, is_published, category, animation_type, canvas_width, canvas_height')
    .eq('id', templateId);

  if (userId) {
    query = query.eq('user_id', userId);
  }

  const { data, error } = await query.maybeSingle<CustomTemplateRow>();

  if (error) {
    throw new Error(`Failed to fetch custom template: ${error?.message ?? 'Unknown error'}`);
  }

  if (!data) {
    return null;
  }

  const { data: itemsData, error: itemsError } = await supabase
    .from('custom_template_items')
    .select('*')
    .eq('template_id', data.id)
    .order('order_index', { ascending: true });

  if (itemsError) {
    throw new Error(`Failed to fetch template items: ${itemsError?.message ?? 'Unknown error'}`);
  }

  const items: TemplateItem[] = (itemsData ?? []).map((item: CustomTemplateItemRow) => ({
    imageUrl: item.image_url ?? undefined,
    text: item.text_content ?? undefined,
    hasLink: item.has_link ?? undefined,
    linkUrl: item.link_url ?? undefined,
    linkDescription: item.link_description ?? undefined,
    index: item.order_index ?? undefined,
    coordinates: { x: item.pos_x ?? 0, y: item.pos_y ?? 0 },
    size:
      item.width != null && item.height != null
        ? {
            width: item.width,
            height: item.height,
          }
        : undefined,
    scalePercent: item.scale_percent ?? undefined,
    font: item.type === 'text'
      ? {
          size: item.font_size ?? 18,
          weight: item.font_weight ?? 600,
          color: item.font_color ?? '#000000',
          family: item.font_family ?? 'classic',
          decoration: item.text_decoration as
            | 'underline'
            | 'line-through'
            | 'none'
            | 'underline line-through'
            | undefined,
        }
      : undefined,
    rotation: item.rotation ?? 0,
  }));

  return {
    id: data.id,
    userId: data.user_id,
    backgroundImageUrl: data.background_image_url ?? undefined,
    backgroundColor: data.background_color ?? undefined,
    isBackgroundColored: data.is_background_colored ?? undefined,
    thumbnailUrl: data.template_thumbnail ?? undefined,
    animationType: data.animation_type ?? 'default',
    items,
    isPublished: data.is_published ?? undefined,
    category: data.category ?? undefined,
    canvasWidth: data.canvas_width ?? undefined,
    canvasHeight: data.canvas_height ?? undefined,
  };
}

export async function getTemplatesByUserId(userId: string): Promise<UserTemplateSummary[]> {
  const { data, error } = await supabase
    .from('custom_templates')
    .select('id, user_id, background_image_url, background_color, is_background_colored, template_thumbnail, is_published, created_at, category, animation_type, canvas_width, canvas_height')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .returns<CustomTemplateRow[]>();

  if (error) {
    throw new Error(`Failed to fetch user templates: ${error?.message ?? 'Unknown error'}`);
  }

  return (data ?? []).map((template) => ({
    id: template.id,
    userId: template.user_id,
    backgroundImageUrl: template.background_image_url ?? undefined,
    backgroundColor: template.background_color ?? undefined,
    isBackgroundColored: template.is_background_colored ?? undefined,
    thumbnailUrl: template.template_thumbnail ?? undefined,
    isPublished: template.is_published ?? undefined,
    category: template.category ?? undefined,
    animationType: template.animation_type ?? 'default',
    canvasWidth: template.canvas_width ?? undefined,
    canvasHeight: template.canvas_height ?? undefined,
    createdAt: template.created_at ?? undefined,
  }));
}

export async function deleteTemplateById(userId: string, templateId: string) {
  const { data: template, error: templateError } = await supabase
    .from('custom_templates')
    .select('id')
    .eq('id', templateId)
    .eq('user_id', userId)
    .maybeSingle<{ id: string }>();

  if (templateError) {
    throw new Error(`Failed to find template: ${templateError?.message ?? 'Unknown error'}`);
  }

  if (!template) {
    throw new Error('삭제할 템플릿을 찾을 수 없습니다.');
  }

  const { error: itemsError } = await supabase
    .from('custom_template_items')
    .delete()
    .eq('template_id', templateId);

  if (itemsError) {
    throw new Error(`Failed to delete template items: ${itemsError?.message ?? 'Unknown error'}`);
  }

  const { error } = await supabase
    .from('custom_templates')
    .delete()
    .eq('id', templateId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Failed to delete template: ${error?.message ?? 'Unknown error'}`);
  }
}

export async function publishTemplateById(userId: string, templateId: string) {
  const { data: template, error: templateError } = await supabase
    .from('custom_templates')
    .select('id')
    .eq('id', templateId)
    .eq('user_id', userId)
    .maybeSingle<{ id: string }>();

  if (templateError) {
    throw new Error(`Failed to find template: ${templateError?.message ?? 'Unknown error'}`);
  }

  if (!template) {
    throw new Error('배포할 템플릿을 찾을 수 없습니다.');
  }

  const { error } = await supabase
    .from('custom_templates')
    .update({ is_published: true })
    .eq('id', templateId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Failed to publish template: ${error?.message ?? 'Unknown error'}`);
  }

  const { error: unpublishError } = await supabase
    .from('custom_templates')
    .update({ is_published: false })
    .eq('user_id', userId)
    .neq('id', templateId);

  if (unpublishError) {
    throw new Error(`Failed to unpublish templates: ${unpublishError?.message ?? 'Unknown error'}`);
  }
}
