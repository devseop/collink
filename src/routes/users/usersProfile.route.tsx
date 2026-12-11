import { createRoute, redirect } from '@tanstack/react-router';
import usersRoute from './users.route';
import { useAuth } from '../../hooks/useAuth';
import { useGetProfile } from '../../hooks/users/useGetProfile';
import {
  useCreateProfileLink,
  useDeleteProfileLink,
  useGetProfileLinks,
  useUpdateProfileLinkActive,
  useUpdateProfileLinkUrl,
} from '../../hooks/users/useProfileLinks';
import { useGetTemplatesByUserId } from '../../hooks/templates/useGetTemplatesByUserId';
import { useDeleteTemplateById } from '../../hooks/templates/useDeleteTemplateById';
import { usePublishTemplateById } from '../../hooks/templates/usePublishTemplateById';
import { useCallback, useEffect, useMemo, useRef, useState, type Key } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Button, Menu, MenuItem, MenuTrigger } from 'react-aria-components';
import { formatDate } from '../../utils/formatDate';
import ConfirmModal from '../../components/ConfirmModal';
import { Popover } from '../../components/Popover';
import { SnsSettingsSheet, type SnsListItem } from '../../components/SnsSettingsSheet';
import { toastQueue } from '../../components/appToastQueue';
import { TemplateMediaPreview } from '../../components/TemplateMediaPreview';
import { usePlatforms } from '../../hooks/usePlatforms';
import { supabase } from '../../lib/supabaseClient';
import { getProfile } from '../../api/profileAPI';
import { getCurrentHostname, isAuthBypassEnabled, previewUser } from '../../utils/authBypass';

import type { ProfileLink, ProfileLinkType } from '../../api/profileLinksAPI';

import IconBell from '../../assets/icons/ic_bell.svg?react';
import IconSettings from '../../assets/icons/ic_settings_stroke.svg?react';
import IconMoreStroke from '../../assets/icons/ic_more_stroke.svg?react';
import IconAdd from '../../assets/icons/ic_add_stroke.svg?react';
import IconLogout from '../../assets/icons/ic_logout_stroke_colored.svg?react';
import IconLinkSmall from '../../assets/icons/ic_link_small.svg?react';
import IconImage from '../../assets/icons/ic_image_stroke.svg?react';

const PLATFORM_TYPE_MAP: Record<string, ProfileLinkType> = {
  instagram: 'instagram',
  youtube: 'youtube',
  tiktok: 'tiktok',
  x: 'twitter',
  twitter: 'twitter',
  email: 'email',
};

const getPlatformType = (platformLogoKey?: string): ProfileLinkType | undefined => {
  if (!platformLogoKey) return undefined;
  return PLATFORM_TYPE_MAP[platformLogoKey];
};

const normalizeExternalUrl = (link: ProfileLink) => {
  const value = link.url.trim();
  if (!value) return null;
  if (link.type === 'email' || link.platformLogoKey === 'email') {
    return value.startsWith('mailto:') ? value : `mailto:${value}`;
  }
  if (/^https?:\/\//i.test(value)) return value;

  switch (link.type) {
    case 'instagram':
      return `https://www.instagram.com/${value.replace(/^@/, '')}`;
    case 'youtube':
      return `https://www.youtube.com/${value}`;
    case 'tiktok':
      return `https://www.tiktok.com/@${value.replace(/^@/, '')}`;
    case 'twitter':
      return `https://x.com/${value.replace(/^@/, '')}`;
    default:
      return `https://${value}`;
  }
};

const usersProfileRoute = createRoute({
  path: '$userId/profile',
  getParentRoute: () => usersRoute,
  beforeLoad: async ({ params }) => {
    const redirectToOwnProfile = (userId: string) =>
      redirect({
        to: '/users/$userId/profile',
        params: { userId },
        replace: true,
        search: { toast: undefined },
      });

    if (isAuthBypassEnabled(getCurrentHostname())) {
      if (params.userId !== previewUser.id) {
        throw redirectToOwnProfile(previewUser.id);
      }
      return;
    }

    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error || !session) {
      throw redirect({
        to: '/logIn',
        replace: true,
      });
    }

    if (session.user.id !== params.userId) {
      throw redirectToOwnProfile(session.user.id);
    }

    const profile = await getProfile(session.user.id);

    if (!profile?.username?.trim()) {
      throw redirect({
        to: '/users/$userId/setUsername',
        params: { userId: session.user.id },
        replace: true,
      });
    }
  },
  validateSearch: (search: Record<string, unknown>) => ({
    toast: typeof search.toast === 'string' ? search.toast : undefined,
  }),
  component: function UsersProfilePage() {
    const { toast } = usersProfileRoute.useSearch();
    const { userId } = usersProfileRoute.useParams();
    const { user, signOut } = useAuth();
    const profileUserId = user?.id ?? userId;
    const navigate = useNavigate();
    const { data: profile } = useGetProfile(profileUserId);
    const { data: profileLinks = [] } = useGetProfileLinks(profileUserId);
    const { mutate: updateProfileLinkActive } = useUpdateProfileLinkActive();
    const { mutateAsync: updateProfileLinkUrl } = useUpdateProfileLinkUrl();
    const { mutateAsync: createProfileLink } = useCreateProfileLink();
    const { mutate: deleteProfileLink } = useDeleteProfileLink();
    const { data: templates } = useGetTemplatesByUserId(profileUserId);
    const { data: platforms = [] } = usePlatforms();
    const { mutate: deleteTemplate } = useDeleteTemplateById();
    const { mutate: publishTemplate } = usePublishTemplateById();
    const { username, avatarUrl, displayName, bio } = profile ?? {};
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);
    const menuRootRef = useRef<HTMLDivElement | null>(null);
    const [confirmAction, setConfirmAction] = useState<null | {
      type: 'delete' | 'publish';
      templateId: string;
    }>(null);
    const [isSnsSheetOpen, setIsSnsSheetOpen] = useState(false);
    const lastConfirmActionRef = useRef<{
      type: 'delete' | 'publish';
      templateId: string;
    } | null>(null);

    const showToast = useCallback((title: string, description?: string) => {
      toastQueue.add({ title, description }, { timeout: 2400 });
    }, []);

    const snsList = useMemo<SnsListItem[]>(
      () =>
        platforms.map((platform) => ({
          platformId: platform.id,
          type: getPlatformType(platform.platformLogoKey),
          name: platform.platformName,
          logoSrc: platform.platformLogo,
        })),
      [platforms]
    );

    const { visibleSns } = useMemo(() => {
      const linksWithUrl = profileLinks.filter((link) => Boolean(link.url?.trim()));
      const activeLinksWithUrl = linksWithUrl.filter((link) => link.isActive);
      const hasAnyUrl = linksWithUrl.length > 0;

      const visible = hasAnyUrl
        ? activeLinksWithUrl.map((link) => ({
            type: link.type,
            name: link.platformName,
            logoSrc: link.platformLogo,
            link,
          }))
        : snsList.slice(0, 4).map((sns) => ({
            ...sns,
            link:
              profileLinks.find((link) =>
                sns.platformId ? link.platformId === sns.platformId : link.type === sns.type
              ) ?? null,
          }));

      return {
        visibleSns: visible as Array<SnsListItem & { link: ProfileLink | null }>,
      };
    }, [profileLinks, snsList]);

    const openSnsSheet = () => setIsSnsSheetOpen(true);
    const closeSnsSheet = () => setIsSnsSheetOpen(false);

    // TODO: 공지사항, 블로그, 피드백 페이지 추가
    const handleSettingsAction = useCallback(
      async (key: Key) => {
        switch (key) {
          case 'notice':
            // navigate({ to: '/notice' });
            break;
          case 'feedback':
            // navigate({ to: '/feedback' });
            break;
          case 'blog':
            window.open('/blog', '_blank', 'noopener,noreferrer');
            break;
          case 'logout':
            await signOut();
            navigate({ to: '/', search: {} });
            break;
          default:
            break;
        }
      },
      [navigate, signOut]
    );

    const handleGoToNewTemplate = () => {
      navigate({ to: '/templates/edit', search: { templateId: undefined, source: 'profile' } });
    };

    const handleEditTemplate = (templateId: string) => {
      navigate({ to: '/templates/edit', search: { templateId, source: 'profile' } });
    };

    const handleDeleteTemplate = (templateId: string) => {
      const action = { type: 'delete', templateId } as const;
      lastConfirmActionRef.current = action;
      setConfirmAction(action);
    };

    const handlePublishTemplate = (templateId: string) => {
      const action = { type: 'publish', templateId } as const;
      lastConfirmActionRef.current = action;
      setConfirmAction(action);
    };

    const handleConfirmAction = () => {
      if (!confirmAction) return;
      if (!user?.id) return;
      if (confirmAction.type === 'delete') {
        deleteTemplate({ userId: user.id, templateId: confirmAction.templateId });
      }
      if (confirmAction.type === 'publish') {
        publishTemplate({ userId: user.id, templateId: confirmAction.templateId });
      }
      setConfirmAction(null);
    };

    const handleOpenSnsLink = (link: ProfileLink | null) => {
      if (!link) return;
      const url = normalizeExternalUrl(link);
      if (!url) return;
      window.open(url, '_blank', 'noopener,noreferrer');
    };

    const renderSnsButtons = () => (
      <div className="flex flex-row gap-2 items-center">
        {visibleSns.map((sns) => {
          const isDisabled = !sns.link?.url || !sns.link.isActive;
          const disabledClassName = isDisabled ? 'opacity-20 cursor-not-allowed' : '';

          return (
            <button
              key={sns.platformId ?? sns.type ?? sns.name}
              type="button"
              className={`flex h-5 w-5 items-center justify-center ${disabledClassName}`}
              disabled={isDisabled}
              onClick={() => {
                handleOpenSnsLink(sns.link);
              }}
            >
              {sns.logoSrc ? (
                <img src={sns.logoSrc} alt="" className="h-5 w-5 object-contain" draggable={false} />
              ) : (
                <span className="block h-5 w-5 rounded-full bg-[#EDEDED]" aria-hidden />
              )}
            </button>
          );
        })}
        <button
          type="button"
          aria-label="SNS 링크 설정 열기"
          onClick={openSnsSheet}
          className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E5E5E5]"
        >
          <IconAdd className="h-[13px] w-[13px]" aria-hidden />
        </button>
      </div>
    );

    const handleCancelAction = () => setConfirmAction(null);

    useEffect(() => {
      if (!openMenuId) return;
      const handleOutsideClick = (event: MouseEvent) => {
        const target = event.target as HTMLElement;
        if (menuRootRef.current?.contains(target)) return;
        setOpenMenuId(null);
      };
      document.addEventListener('mousedown', handleOutsideClick);
      return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, [openMenuId]);

    useEffect(() => {
      if (toast !== 'updated' && toast !== 'created') return;
      showToast(toast === 'created' ? '템플릿이 생성되었습니다' : '템플릿이 업데이트되었습니다');
      navigate({
        to: '/users/$userId/profile',
        params: { userId },
        search: { toast: undefined },
        replace: true,
      });
    }, [toast, navigate, showToast, userId]);

    return (
      <div className="flex flex-col pb-8">
        <header className="flex h-12 items-center justify-between">
          <h1 className="text-[22px] font-extrabold tracking-[-0.03em] text-[#111111]">내 링꾸</h1>
          <div className="flex items-center gap-4">
            <button type="button" aria-label="알림" className="flex h-8 w-8 items-center justify-center">
              <IconBell className="h-6 w-6" aria-hidden />
            </button>
            <MenuTrigger>
              <Button
                aria-label="설정"
                className="flex h-8 w-8 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-black/20"
              >
                <IconSettings className="w-6 h-6" aria-hidden />
              </Button>
              <Popover className="mr-2 w-[160px] rounded-xl bg-white shadow-lg">
                <Menu
                  className="flex flex-col outline-none"
                  onAction={handleSettingsAction}
                >
                  {/* <MenuItem
                    id="notice"
                    className="cursor-pointer rounded-lg px-5 py-3 text-sm font-medium outline-none data-[focused]:bg-[#F5F5F5]"
                  >
                    공지사항
                  </MenuItem>
                  <MenuItem
                    id="blog"
                    className="cursor-pointer rounded-lg px-5 py-3 text-sm font-medium outline-none data-[focused]:bg-[#F5F5F5]"
                  >
                    블로그
                  </MenuItem>
                  <MenuItem
                    id="feedback"
                    className="cursor-pointer rounded-lg px-5 py-3 text-sm font-medium outline-none data-[focused]:bg-[#F5F5F5]"
                  >
                    의견 남기기
                  </MenuItem>
                  <Separator className="bg-[#E9E9E9] h-[1px]" /> */}
                  <MenuItem
                    id="logout"
                    className="flex flex-row gap-2 items-center cursor-pointer rounded-lg px-5 py-3 outline-none data-[focused]:bg-[#FFF1F0]"
                  >
                    <IconLogout className="w-5 h-5 text-[#FC4346]" aria-hidden />
                    <span className="text-sm font-medium text-[#FC4346]">로그아웃</span>
                  </MenuItem>
                </Menu>
              </Popover>
            </MenuTrigger>
          </div>
        </header>

        <section className="mt-[28px] flex items-start justify-between">
          <div className="min-w-0 pt-1">
            <p className="text-[15px] font-bold leading-none text-[#111111]">{displayName || username}</p>
            <div className="mt-[9px] flex items-center gap-1.5">
              <p className="text-[12px] font-medium leading-none text-[#777777]">linkku.us/{username}</p>
              <IconLinkSmall className="h-3 w-3 text-[#111111]" aria-hidden />
            </div>
            <div className="mt-[14px]">{renderSnsButtons()}</div>
            {bio && <p className="mt-3 text-[13px] leading-relaxed text-[#4B4B4B]">{bio}</p>}
          </div>
          {avatarUrl ? (
            <img src={avatarUrl} className="h-[72px] w-[72px] shrink-0 rounded-full object-cover" alt="Profile" />
          ) : (
            <div className="h-[72px] w-[72px] shrink-0 rounded-full bg-[#F0F0F0]" aria-hidden />
          )}
        </section>

        <button className="mt-[50px] flex h-[53px] w-full flex-row items-center justify-center gap-2 rounded-xl bg-[#A8FF80] px-4 transition-transform active:scale-[0.99]" onClick={handleGoToNewTemplate}>
          <IconAdd className="h-7 w-7" aria-hidden />
          <span className="text-[16px] font-bold text-black">새 템플릿 만들기</span>
        </button>
        {(templates ?? []).length === 0 && (
          <div className="mt-6 flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#D8D8D8] bg-[#FAFAFA] px-6 text-center">
            <p className="text-base font-semibold text-[#222222]">아직 만든 템플릿이 없어요.</p>
            <p className="text-sm leading-relaxed text-[#777777]">첫 템플릿을 만들면 프로필 링크에서 바로 사용할 수 있어요.</p>
          </div>
        )}
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6">
          {(templates ?? []).map((template) => (
            <div className="w-full" key={template.id}>
              <div className="flex flex-col gap-[13px]">
                <button
                  type="button"
                  className="relative aspect-[190/286] w-full overflow-hidden rounded-xl bg-[#F1F1F1] text-left shadow-[0_1px_0_rgba(0,0,0,0.04)] transition-transform active:scale-[0.99]"
                  onClick={() => handleEditTemplate(template.id)}
                >
                  {template.thumbnailUrl || template.backgroundImageUrl ? (
                    <TemplateMediaPreview
                      source={template.thumbnailUrl ?? template.backgroundImageUrl}
                      alt="템플릿 썸네일"
                      className="h-full w-full object-cover"
                    />
                  ) : template.isBackgroundColored && template.backgroundColor ? (
                    <div className="h-full w-full" style={{ backgroundColor: template.backgroundColor }} />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#F1F1F1]" aria-hidden>
                      <IconImage className="h-[104px] w-[104px] opacity-20" />
                    </div>
                  )}
                  <span className={`absolute right-2 top-2 rounded-full px-2 py-1 text-[10px] font-semibold ${
                    template.isPublished ? 'bg-[#B1FF8D] text-black' : 'bg-white/90 text-[#666666]'
                  }`}>
                    {template.isPublished ? '게시중' : '초안'}
                  </span>
                </button>
                <div className="flex flex-row justify-between px-3 items-center">
                  <span className="text-[14px] font-medium text-black">
                    {formatDate(template.createdAt)}
                  </span>
                  <div className="relative" ref={openMenuId === template.id ? menuRootRef : null}>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuId((current) => (current === template.id ? null : template.id))
                      }
                    >
                      <IconMoreStroke className="w-5 h-5" aria-hidden />
                    </button>
                    {openMenuId === template.id && (
                      <div className="absolute right-0 mt-1 flex w-[80px] flex-col gap-2 rounded-md border bg-white p-2 shadow-lg">
                        <button
                          type="button"
                          className="text-[14px] w-full"
                          onClick={() => {
                            setOpenMenuId(null);
                            handleEditTemplate(template.id);
                          }}
                        >
                          수정하기
                        </button>
                        {!template.isPublished && (
                          <>
                            <button
                              type="button"
                              className="text-[14px] w-full"
                              onClick={() => {
                                setOpenMenuId(null);
                                handleDeleteTemplate(template.id);
                              }}
                            >
                              삭제하기
                            </button>
                            <button
                              type="button"
                              className="text-[14px] w-full"
                              onClick={() => {
                                setOpenMenuId(null);
                                handlePublishTemplate(template.id);
                              }}
                            >
                              배포하기
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div> 
        <SnsSettingsSheet
          isOpen={isSnsSheetOpen}
          onClose={closeSnsSheet}
          profileLinks={profileLinks}
          snsList={snsList}
          onToggleActive={(link, isActive) => {
            if (!user?.id) return;
            updateProfileLinkActive({
              id: link.id,
              isActive,
              userId: user.id,
            });
          }}
          onAdd={async (item, inputValue) => {
            if (!user?.id) return;
            await createProfileLink({
              userId: user.id,
              platformId: item.platformId,
              type: item.type,
              url: inputValue,
            });
            window.setTimeout(() => showToast('SNS 링크가 추가되었습니다'), 240);
          }}
          onEdit={async (link, inputValue) => {
            if (!user?.id) return;
            await updateProfileLinkUrl({ id: link.id, url: inputValue, userId: user.id });
            window.setTimeout(() => showToast('SNS 링크가 수정되었습니다'), 240);
          }}
          onDelete={(link) => {
            if (!user?.id) return;
            deleteProfileLink({ id: link.id, userId: user.id });
          }}
        />
        {lastConfirmActionRef.current && (
          <ConfirmModal
            isOpen={confirmAction !== null}
            title={lastConfirmActionRef.current.type === 'delete' ? '템플릿을 삭제할까요?' : '템플릿을 배포할까요?'}
            message={
              lastConfirmActionRef.current.type === 'delete'
                ? '삭제하면 복구할 수 없습니다.'
                : '배포하면 기존 배포 템플릿이 해제됩니다.'
            }
            confirmLabel={lastConfirmActionRef.current.type === 'delete' ? '삭제하기' : '배포하기'}
            cancelLabel="취소"
            onConfirm={handleConfirmAction}
            onCancel={handleCancelAction}
          />
        )}
      </div>
    );
  }
});

export default usersProfileRoute;
