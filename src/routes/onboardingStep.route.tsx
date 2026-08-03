/* eslint-disable react-refresh/only-export-components */
import { createRoute, redirect, useNavigate, useParams } from '@tanstack/react-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import onboardingRoute from './onboarding.route';
import IconLogo from '../assets/icons/symbol_linkku.svg?react';
import IconImage from '../assets/icons/ic_image_stroke.svg?react';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { useDefaultTemplates } from '../hooks/useDefaultTemplates';
import { usePlatforms } from '../hooks/usePlatforms';
import { useOnboardingStore } from '../stores/onboardingStore';
import { checkUsernameAvailability, updateProfileDetails, updateUsername } from '../api/profileAPI';
import { saveOnboardingPlatformLinks } from '../api/platformAPI';
import { useTemplateSelectionStore } from '../stores/templateSelectionStore';
import { useTemplateEditorStore, type TemplateEditorSnapshot } from '../stores/templateEditorStore';
import { mapTemplateToEditorState } from '../utils/editorOverlayMapper';
import { isVideoSource } from '../utils/media';
import type { DefaultTemplate, TemplateItem } from '../types/templates';

const STEPS = ['link', 'template', 'platforms', 'links', 'profile', 'complete'] as const;
type OnboardingStep = (typeof STEPS)[number];

const isOnboardingStep = (value: string): value is OnboardingStep =>
  STEPS.includes(value as OnboardingStep);

const onboardingStepRoute = createRoute({
  path: '$step',
  getParentRoute: () => onboardingRoute,
  beforeLoad: ({ params }) => {
    if (!isOnboardingStep(params.step)) {
      throw redirect({ to: '/onboarding/$step', params: { step: 'link' }, replace: true });
    }
  },
  component: OnboardingStepPage,
});

function OnboardingStepPage() {
  const { step: rawStep } = useParams({ from: '/onboarding/$step' });
  const step = isOnboardingStep(rawStep) ? rawStep : 'link';

  if (step === 'link') return <UsernameStep />;
  if (step === 'template') return <TemplateStep />;
  if (step === 'platforms') return <PlatformStep />;
  if (step === 'links') return <LinksStep />;
  if (step === 'profile') return <ProfileStep />;
  return <CompleteStep />;
}

function OnboardingLayout({
  step,
  children,
  hideNavigation = false,
}: {
  step: OnboardingStep;
  children: React.ReactNode;
  hideNavigation?: boolean;
}) {
  const navigate = useNavigate();
  const reset = useOnboardingStore((state) => state.reset);
  const stepIndex = STEPS.indexOf(step);

  const handleBack = () => {
    if (stepIndex <= 0) return;
    navigate({ to: '/onboarding/$step', params: { step: STEPS[stepIndex - 1] } });
  };

  const handleSkip = () => {
    reset();
    navigate({ to: '/', replace: true, search: {} });
  };

  return (
    <main className="flex h-full min-h-0 flex-col bg-white p-4">
      {step === 'link' ? (
        <IconLogo className="h-[28px] w-auto self-start" aria-label="링꾸" />
      ) : !hideNavigation ? (
        <header className="grid h-7 grid-cols-[68px_1fr_68px] items-center">
          {stepIndex > 1 ? (
            <button type="button" className="text-left text-[13px] font-medium text-[#555555]" onClick={handleBack}>
              뒤로 가기
            </button>
          ) : (
            <span aria-hidden />
          )}
          <div className="relative mx-auto h-1 w-[99px] overflow-hidden rounded-full bg-[#D9D9D9]" aria-label={`${stepIndex} / ${STEPS.length - 1} 단계`}>
            <span
              className="absolute left-0 top-0 h-full rounded-full bg-[#082313]"
              style={{ width: `${Math.max(1, Math.min(stepIndex, STEPS.length - 1)) * 20}%` }}
            />
          </div>
          <button type="button" className="text-right text-[13px] font-medium text-[#555555]" onClick={handleSkip}>
            건너뛰기
          </button>
        </header>
      ) : null}
      {children}
    </main>
  );
}

function StepHeading({ title, description }: { title: React.ReactNode; description: React.ReactNode }) {
  return (
    <div className="text-center">
      <h1 className="whitespace-pre-line text-[28px] font-extrabold leading-[1.25] tracking-[-0.04em] text-[#222222]">{title}</h1>
      <div className="mt-[27px] text-[14px] font-medium leading-[1.55] tracking-[-0.02em] text-[#777777]">{description}</div>
    </div>
  );
}

function BottomButton({
  children,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <div className="mt-auto pt-5 pb-[calc(env(safe-area-inset-bottom)+8px)]">
      <button
        type="button"
        className="ios-squircle h-[49px] w-full bg-[#A8FF80] px-4 text-[16px] font-bold text-[#111111] disabled:bg-[#E5E5E5] disabled:text-[#A8A8A8]"
        disabled={disabled}
        onClick={onClick}
      >
        {children}
      </button>
    </div>
  );
}

type Availability = 'idle' | 'checking' | 'available' | 'taken' | 'error';
type OnboardingLink = {
  platform: { id: string; platformName: string; platformLogo: string };
  url: string;
};

const applyOnboardingInfoToTemplateItems = (
  items: TemplateItem[] = [],
  displayName: string,
  bio: string,
  links: OnboardingLink[]
) => {
  let textIndex = 0;
  let imageIndex = 0;

  return items.map((item) => {
    if (item.text !== undefined || item.font) {
      const nextText = textIndex === 0 ? displayName : textIndex === 1 ? bio : item.text;
      textIndex += 1;
      return { ...item, text: nextText ?? item.text };
    }

    if (item.imageUrl) {
      const link = links[imageIndex];
      imageIndex += 1;
      return link
        ? {
            ...item,
            hasLink: true,
            linkUrl: link.url,
            linkDescription: link.platform.platformName,
          }
        : item;
    }

    return item;
  });
};

function UsernameStep() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const username = useOnboardingStore((state) => state.username);
  const setUsername = useOnboardingStore((state) => state.setUsername);
  const debouncedUsername = useDebounce(username.trim().toLowerCase(), 500);
  const [availability, setAvailability] = useState<Availability>('idle');
  const [isSaving, setIsSaving] = useState(false);
  const requestIdRef = useRef(0);
  const isValid = /^[a-z0-9._-]{3,24}$/.test(username.trim());

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    if (!debouncedUsername || !/^[a-z0-9._-]{3,24}$/.test(debouncedUsername) || !user?.id) {
      setAvailability('idle');
      return;
    }

    setAvailability('checking');
    checkUsernameAvailability(debouncedUsername, user.id)
      .then((available) => {
        if (requestId === requestIdRef.current) setAvailability(available ? 'available' : 'taken');
      })
      .catch(() => {
        if (requestId === requestIdRef.current) setAvailability('error');
      });
  }, [debouncedUsername, user?.id]);

  const handleContinue = async () => {
    if (!user?.id || availability !== 'available') return;
    setIsSaving(true);
    try {
      await updateUsername(user.id, debouncedUsername);
      setUsername(debouncedUsername);
      navigate({ to: '/onboarding/$step', params: { step: 'template' } });
    } catch (error) {
      setAvailability(error instanceof Error && error.message.includes('이미 사용') ? 'taken' : 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <OnboardingLayout step="link">
      <div className="pt-[78px]">
        <StepHeading
          title="링꾸에 오신걸 환영해요!"
          description={<>먼저 링꾸에서 사용할 주소를 입력해주세요.<br />입력한 주소는 언제든 변경할 수 있어요.</>}
        />
        <div className="mt-[50px]">
          <label className={`flex h-[46px] items-center rounded-xl bg-[#F4F4F4] px-4 text-[14px] ${availability === 'taken' ? 'ring-1 ring-[#FF5B5B]' : ''}`}>
            <span className="shrink-0 font-medium text-[#777777]">linkku.us/</span>
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''))}
              className="min-w-0 flex-1 bg-transparent font-medium text-[#222222] outline-none placeholder:text-[#B0B0B0]"
              placeholder="username"
              autoCapitalize="none"
              autoCorrect="off"
              maxLength={24}
            />
          </label>
          <div className="mt-2 min-h-5 px-[14px] text-[12px] font-medium">
            {availability === 'checking' && <span className="text-[#8A8A8A]">사용 가능 여부를 확인하고 있어요.</span>}
            {availability === 'taken' && <span className="text-[#FF4F4F]">이미 사용 중인 이름이에요.</span>}
            {availability === 'available' && <span className="text-[#35A853]">사용할 수 있는 이름이에요.</span>}
            {availability === 'error' && <span className="text-[#FF4F4F]">이름을 확인하지 못했어요. 잠시 후 다시 시도해주세요.</span>}
            {availability === 'idle' && username && !isValid && <span className="text-[#8A8A8A]">영문 소문자, 숫자, 점, 밑줄을 3자 이상 입력해주세요.</span>}
          </div>
        </div>
      </div>
      <div className="mt-[27px]">
        <button
          type="button"
          className="ios-squircle h-[47px] w-full border border-[#DDDDDD] bg-white px-4 text-[16px] font-bold text-[#111111] disabled:bg-white disabled:text-[#B5B5B5]"
          disabled={availability !== 'available' || isSaving}
          onClick={handleContinue}
        >
          계속
        </button>
      </div>
    </OnboardingLayout>
  );
}

function TemplateStep() {
  const navigate = useNavigate();
  const { templates, isLoading, error } = useDefaultTemplates();
  const selectedTemplate = useOnboardingStore((state) => state.selectedTemplate);
  const setSelectedTemplate = useOnboardingStore((state) => state.setSelectedTemplate);

  return (
    <OnboardingLayout step="template">
      <div className="flex min-h-0 flex-1 flex-col pt-[34px]">
        <StepHeading title="이런 템플릿은 어때요?" description="우선 눈길이 가는 스타일을 골라보세요." />
        <div className="mt-[50px] min-h-0 flex-1 overflow-y-auto pb-2 scrollbar-none">
          {error && <p className="text-center text-xs text-[#FF4F4F]">템플릿을 불러오지 못했어요.</p>}
          <div className="grid grid-cols-2 gap-x-4 gap-y-[17px]">
            {(isLoading ? Array.from({ length: 4 }) : templates).map((template, index) => {
              if (isLoading) {
                return (
                  <div key={`template-skeleton-${index}`} className="relative aspect-[190/360] overflow-hidden rounded-xl border border-[#E2E2E2] bg-[#F1F1F1]">
                    <div className="flex h-full w-full items-center justify-center">
                      <IconImage className="h-[120px] w-[120px] opacity-20" aria-hidden />
                    </div>
                  </div>
                );
              }
              const resolvedTemplate = template as DefaultTemplate;
              const isSelected = selectedTemplate?.id === resolvedTemplate.id;
              return (
                <button key={resolvedTemplate.id ?? index} type="button" onClick={() => setSelectedTemplate(resolvedTemplate)} className="text-left">
                  <div className={`relative aspect-[190/360] overflow-hidden rounded-xl border border-[#E2E2E2] bg-[#F1F1F1] ${isSelected ? 'ring-2 ring-[#8BEF62]' : ''}`}>
                    <TemplateBackground template={resolvedTemplate} />
                    {isSelected && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#8BEF62] text-[11px] font-bold">✓</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <BottomButton disabled={!selectedTemplate} onClick={() => navigate({ to: '/onboarding/$step', params: { step: 'platforms' } })}>
        이 템플릿으로 시작하기
      </BottomButton>
    </OnboardingLayout>
  );
}

function PlatformStep() {
  const navigate = useNavigate();
  const { data: platforms = [], isLoading } = usePlatforms();
  const selectedPlatforms = useOnboardingStore((state) => state.selectedPlatforms);
  const togglePlatform = useOnboardingStore((state) => state.togglePlatform);
  const canContinue = selectedPlatforms.length > 0;

  return (
    <OnboardingLayout step="platforms">
      <div className="pt-[34px]">
        <StepHeading title={<>어떤 플랫폼을<br />사용하고 있나요?</>} description={<>이어 진행하려면 최대 5개까지 선택해주세요.<br />선택한 플랫폼은 언제든 수정이 가능해요.</>} />
        <div className="mt-[63px] grid grid-cols-3 gap-x-4 gap-y-4">
          {platforms.map((platform) => {
            const selected = selectedPlatforms.some((item) => item.id === platform.id);
            return (
              <button
                key={platform.id}
                type="button"
                onClick={() => togglePlatform(platform)}
                className={`flex aspect-square w-full flex-col items-center justify-center gap-[14px] rounded-xl border bg-white ${selected ? 'border-[#8BEF62] ring-1 ring-[#8BEF62]' : 'border-[#DDDDDD]'}`}
              >
                <img src={platform.platformLogo} alt="" className="h-[45px] w-[45px] object-contain opacity-70" />
                <span className="max-w-full truncate text-[13px] font-bold text-[#111111]">{platform.platformName}</span>
              </button>
            );
          })}
        </div>
        {isLoading && <p className="mt-4 text-center text-xs text-[#8A8A8A]">플랫폼을 불러오는 중...</p>}
      </div>
      <BottomButton disabled={!canContinue} onClick={() => navigate({ to: '/onboarding/$step', params: { step: 'links' } })}>계속</BottomButton>
    </OnboardingLayout>
  );
}

function LinksStep() {
  const navigate = useNavigate();
  const selectedPlatforms = useOnboardingStore((state) => state.selectedPlatforms);
  const platformLinks = useOnboardingStore((state) => state.platformLinks);
  const setPlatformLink = useOnboardingStore((state) => state.setPlatformLink);
  const username = useOnboardingStore((state) => state.username);
  const hasAnyLink = selectedPlatforms.some((platform) => platformLinks[platform.id]?.trim());
  const hasSelectedPlatforms = selectedPlatforms.length > 0;

  return (
    <OnboardingLayout step="links">
      <div className="pt-[34px]">
        <StepHeading title="링크를 추가해보세요" description={<>선택한 플랫폼의 주소를 입력하고<br />링꾸의 템플릿을 채워주세요.</>} />
        {hasSelectedPlatforms ? (
          <div className="mt-[63px] flex max-h-[52vh] flex-col gap-4 overflow-y-auto scrollbar-none">
            {selectedPlatforms.map((platform) => (
              <label key={platform.id} className="flex h-[47px] items-center gap-3">
                <span className="flex h-[45px] w-[45px] shrink-0 items-center justify-center rounded-[8px] border border-[#E2E2E2] bg-[#F4F4F4]">
                  <img src={platform.platformLogo} alt="" className="h-[28px] w-[28px] object-contain opacity-70" />
                </span>
                <span className="flex h-[47px] min-w-0 flex-1 items-center rounded-xl bg-[#F4F4F4] px-4 text-[14px]">
                  <span className="shrink-0 font-medium text-[#777777]">linkku.us/</span>
                  <input
                    value={platformLinks[platform.id] ?? ''}
                    onChange={(event) => setPlatformLink(platform.id, event.target.value)}
                    placeholder={username || 'username'}
                    className="min-w-0 flex-1 bg-transparent font-bold text-[#222222] outline-none placeholder:text-[#222222]"
                    inputMode="url"
                  />
                </span>
              </label>
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-2xl bg-[#F8F8F8] px-5 py-8 text-center">
            <p className="text-[14px] font-semibold text-[#222222]">선택된 플랫폼이 없어요.</p>
            <p className="mt-2 text-[12px] leading-5 text-[#777777]">
              링크를 입력하려면 먼저 사용 중인 플랫폼을 선택해주세요.
            </p>
          </div>
        )}
      </div>
      <BottomButton
        disabled={hasSelectedPlatforms && !hasAnyLink}
        onClick={() =>
          navigate({
            to: '/onboarding/$step',
            params: { step: hasSelectedPlatforms ? 'profile' : 'platforms' },
          })
        }
      >
        {hasSelectedPlatforms ? '계속' : '플랫폼 선택하기'}
      </BottomButton>
    </OnboardingLayout>
  );
}

function ProfileStep() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const displayName = useOnboardingStore((state) => state.displayName);
  const bio = useOnboardingStore((state) => state.bio);
  const setProfileInfo = useOnboardingStore((state) => state.setProfileInfo);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleContinue = async () => {
    if (!user?.id || !displayName.trim()) return;
    setIsSaving(true);
    setError(null);
    try {
      await updateProfileDetails(user.id, { displayName, bio });
      navigate({ to: '/onboarding/$step', params: { step: 'complete' } });
    } catch {
      setError('프로필을 저장하지 못했어요. 잠시 후 다시 시도해주세요.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <OnboardingLayout step="profile">
      <div className="pt-[34px]">
        <StepHeading title="마지막은 프로필이에요" description="사진과 별명, 소개도 콘텐츠가 될 수 있어요." />
        <div className="mt-[92px] flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-[13px] font-medium text-[#111111]">
            별명
            <input
              value={displayName}
              onChange={(event) => setProfileInfo(event.target.value, bio)}
              className="h-[46px] rounded-xl bg-[#F4F4F4] px-4 text-[14px] font-bold text-[#222222] outline-none placeholder:text-[#222222]"
              placeholder="username"
              maxLength={30}
            />
          </label>
          <label className="flex flex-col gap-2 text-[13px] font-medium text-[#111111]">
            소개
            <textarea
              value={bio}
              onChange={(event) => setProfileInfo(displayName, event.target.value)}
              className="h-[130px] resize-none rounded-xl bg-[#F4F4F4] px-4 py-[17px] text-[14px] font-bold leading-5 text-[#222222] outline-none placeholder:text-[#222222]"
              placeholder="username"
              maxLength={120}
            />
          </label>
          {error && <p className="text-[11px] text-[#FF4F4F]">{error}</p>}
        </div>
      </div>
      <BottomButton disabled={!displayName.trim() || isSaving} onClick={handleContinue}>계속</BottomButton>
    </OnboardingLayout>
  );
}

function CompleteStep() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const selectedTemplate = useOnboardingStore((state) => state.selectedTemplate);
  const selectedPlatforms = useOnboardingStore((state) => state.selectedPlatforms);
  const platformLinks = useOnboardingStore((state) => state.platformLinks);
  const displayName = useOnboardingStore((state) => state.displayName);
  const bio = useOnboardingStore((state) => state.bio);
  const reset = useOnboardingStore((state) => state.reset);
  const setSelectedTemplate = useTemplateSelectionStore((state) => state.setSelectedTemplate);
  const replaceDraft = useTemplateEditorStore((state) => state.replaceDraft);
  const [isSaving, setIsSaving] = useState(false);

  const links = useMemo(
    () => selectedPlatforms
      .map((platform) => ({ platform, url: platformLinks[platform.id]?.trim() ?? '' }))
      .filter((item) => item.url),
    [platformLinks, selectedPlatforms]
  );

  const handleFinish = async () => {
    if (!user?.id) return;
    setIsSaving(true);
    try {
      await saveOnboardingPlatformLinks(
        user.id,
        links.map((item) => ({ platformId: item.platform.id, url: item.url }))
      );

      if (selectedTemplate) {
        const personalizedTemplate = {
          ...selectedTemplate,
          items: applyOnboardingInfoToTemplateItems(selectedTemplate.items, displayName, bio, links),
        };
        setSelectedTemplate(personalizedTemplate);
        const editorState = mapTemplateToEditorState(personalizedTemplate);
        const snapshot: TemplateEditorSnapshot = {
          backgroundImageUrl: editorState.backgroundImageUrl,
          backgroundFile: null,
          backgroundColor: editorState.backgroundColor,
          isBackgroundColored: editorState.isBackgroundColored,
          overlays: editorState.overlays,
          animationType: selectedTemplate.animationType ?? 'default',
        };
        replaceDraft(snapshot, selectedTemplate.id ?? null);
      }

      reset();
      navigate({ to: '/templates/edit', search: { templateId: undefined, source: undefined }, replace: true });
    } catch {
      setIsSaving(false);
    }
  };

  return (
    <OnboardingLayout step="complete" hideNavigation>
      <div className="flex min-h-0 flex-1 flex-col items-center pt-[7px]">
        <StepHeading title="끝내주는데요!" description={<>아주 좋은 시작이에요.<br />계속해서 내용을 추가하고 링꾸를 꾸며보세요.</>} />
        <div className="mt-[48px] min-h-0 w-full flex-1 overflow-hidden">
          <FinalPreview
            template={selectedTemplate}
            displayName={displayName}
            bio={bio}
            links={links}
          />
        </div>
      </div>
      <BottomButton disabled={isSaving} onClick={handleFinish}>계속해서 링꾸 꾸미기</BottomButton>
    </OnboardingLayout>
  );
}

function TemplateBackground({ template }: { template: DefaultTemplate }) {
  if (template.isBackgroundColored && template.backgroundColor) {
    return <div className="h-full w-full" style={{ backgroundColor: template.backgroundColor }} />;
  }
  const source = template.thumbnailUrl ?? template.backgroundImageUrl;
  if (source) {
    return isVideoSource(source) ? (
      <video src={source} className="h-full w-full object-cover" autoPlay muted loop playsInline aria-label="템플릿 배경 비디오" />
    ) : (
      <img src={source} alt="" className="h-full w-full object-cover" />
    );
  }
  return <div className="flex h-full w-full items-center justify-center"><IconImage className="h-[120px] w-[120px] opacity-20" aria-hidden /></div>;
}

function PreviewItem({ item, template }: { item: TemplateItem; template: DefaultTemplate }) {
  const canvasWidth = template.canvasWidth ?? 430;
  const canvasHeight = template.canvasHeight ?? 932;
  const left = `${((item.coordinates?.x ?? 0) / canvasWidth) * 100}%`;
  const top = `${((item.coordinates?.y ?? 0) / canvasHeight) * 100}%`;
  const width = item.size?.width ? `${(item.size.width / canvasWidth) * 100}%` : undefined;
  const height = item.size?.height ? `${(item.size.height / canvasHeight) * 100}%` : undefined;

  if (item.imageUrl) {
    return <img src={item.imageUrl} alt="" className="absolute object-contain" style={{ left, top, width, height, transform: `rotate(${item.rotation ?? 0}deg)` }} />;
  }

  if (!item.text) return null;
  return (
    <span
      className="absolute whitespace-pre-wrap"
      style={{
        left,
        top,
        color: item.font?.color ?? '#222222',
        fontFamily: item.font?.family,
        fontSize: `${Math.max(6, (item.font?.size ?? 16) * 0.42)}px`,
        fontWeight: item.font?.weight ?? 600,
        transform: `rotate(${item.rotation ?? 0}deg)`,
      }}
    >
      {item.text}
    </span>
  );
}

function FinalPreview({
  template,
  displayName,
  bio,
  links,
}: {
  template: DefaultTemplate | null;
  displayName: string;
  bio: string;
  links: OnboardingLink[];
}) {
  const personalizedItems = useMemo(
    () => applyOnboardingInfoToTemplateItems(template?.items, displayName, bio, links),
    [bio, displayName, links, template?.items]
  );

  return (
    <div className="relative mx-auto h-full w-full overflow-hidden rounded-t-[40px] border-[6px] border-[#E8E8E8] bg-[#F4F0D9] shadow-[0_8px_30px_rgba(0,0,0,0.14)]">
      {template ? <TemplateBackground template={template} /> : <div className="h-full w-full bg-[#F4F0D9]" />}
      {template && personalizedItems.map((item, index) => <PreviewItem key={item.index ?? index} item={item} template={template} />)}
    </div>
  );
}

export default onboardingStepRoute;
