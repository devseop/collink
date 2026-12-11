import { createRoute, redirect, useNavigate, useParams } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { checkUsernameAvailability, createProfile, getProfile, updateUsername } from '../../api/profileAPI';
import { useDebounce } from '../../hooks/useDebounce';
import { getCurrentHostname, isAuthBypassEnabled } from '../../utils/authBypass';
import { getProfileSetupStep } from '../profileSetupFlow';
import usersRoute from './users.route';
import IconLogo from '../../assets/icons/symbol_linkku.svg?react';

const USERNAME_PATTERN = /^[a-z0-9._-]{3,24}$/;

type Availability = 'idle' | 'checking' | 'available' | 'taken' | 'error';

const userSetUsernameRoute = createRoute({
  path: '$userId/setUsername',
  getParentRoute: () => usersRoute,
  loader: async ({ params }) => {
    if (isAuthBypassEnabled(getCurrentHostname())) {
      return { id: params.userId, username: undefined };
    }

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      throw redirect({
        to: '/signUp',
        replace: true,
      });
    }

    if (session.user.id !== params.userId) {
      throw redirect({
        to: '/users/$userId/setUsername',
        params: { userId: session.user.id },
        replace: true,
        search: { toast: undefined },
      });
    }

    let profile = await getProfile(session.user.id);

    if (!profile) {
      profile = await createProfile(session.user.id);
    }

    const setupStep = getProfileSetupStep(profile);

    if (setupStep === 'onboarding') {
      throw redirect({
        to: '/onboarding/$step',
        params: { step: 'link' },
        replace: true,
      });
    }

    if (setupStep === 'profile') {
      throw redirect({
        to: '/users/$userId/profile',
        params: { userId: session.user.id },
        replace: true,
        search: { toast: undefined },
      });
    }

    return profile;
  },
  component: function UserSetUsernamePage() {
    const { userId } = useParams({ from: '/users/$userId/setUsername' });
    const profile = userSetUsernameRoute.useLoaderData();
    const navigate = useNavigate();
    const [username, setUsername] = useState(profile.username ?? '');
    const debouncedUsername = useDebounce(username.trim().toLowerCase(), 500);
    const [availability, setAvailability] = useState<Availability>('idle');
    const [isSaving, setIsSaving] = useState(false);
    const requestIdRef = useRef(0);
    const isValid = USERNAME_PATTERN.test(username.trim());

    useEffect(() => {
      const requestId = ++requestIdRef.current;
      if (!debouncedUsername || !USERNAME_PATTERN.test(debouncedUsername)) {
        setAvailability('idle');
        return;
      }

      setAvailability('checking');
      checkUsernameAvailability(debouncedUsername, userId)
        .then((available) => {
          if (requestId === requestIdRef.current) setAvailability(available ? 'available' : 'taken');
        })
        .catch(() => {
          if (requestId === requestIdRef.current) setAvailability('error');
        });
    }, [debouncedUsername, userId]);

    const handleSave = async () => {
      if (availability !== 'available' || debouncedUsername !== username.trim()) return;
      setIsSaving(true);
      try {
        await updateUsername(userId, debouncedUsername);
        await navigate({
          to: '/users/$userId/profile',
          params: { userId },
          replace: true,
          search: { toast: undefined },
        });
      } catch (error) {
        setAvailability(error instanceof Error && error.message.includes('이미 사용') ? 'taken' : 'error');
      } finally {
        setIsSaving(false);
      }
    };

    const isButtonDisabled =
      isSaving || availability !== 'available' || debouncedUsername !== username.trim();

    return (
      <div className="flex min-h-full flex-col">
        <div className="flex flex-row items-start">
          <IconLogo className="h-5 w-auto" aria-hidden />
        </div>
        <div className="mt-[60px] flex flex-col items-center gap-4 text-center">
          <p className="text-[28px] font-extrabold text-black">링꾸 주소를 정해주세요</p>
          <div className="flex flex-col">
            <p className="text-sm font-medium text-[#6E6E6E]">
              프로필을 보려면 먼저 링꾸에서 사용할 주소가 필요해요.
            </p>
            <p className="text-sm font-medium text-[#6E6E6E]">
              입력한 주소는 언제든 변경할 수 있어요.
            </p>
          </div>
        </div>
        <div className="mt-9 flex flex-col gap-10">
          <div className="flex flex-col gap-2">
            <label
              className={`flex w-full flex-row items-center gap-1 rounded-xl bg-[#F5F5F5] px-4 py-3 ${
                availability === 'taken' ? 'ring-1 ring-[#FF5B5B]' : ''
              }`}
            >
              <span className="shrink-0 text-sm font-regular text-black">linkku.us/</span>
              <input
                className="w-full min-w-0 bg-transparent text-sm font-medium text-black outline-none placeholder:text-black/50"
                type="text"
                placeholder="username"
                value={username}
                onChange={(event) =>
                  setUsername(event.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''))
                }
                autoCapitalize="none"
                autoCorrect="off"
                maxLength={24}
                disabled={isSaving}
              />
            </label>
            <div className="min-h-5 pl-4 text-[12px] font-medium">
              {availability === 'checking' && <span className="text-[#8A8A8A]">사용 가능 여부를 확인하고 있어요.</span>}
              {availability === 'taken' && <span className="text-[#FF4F4F]">이미 사용 중인 이름이에요.</span>}
              {availability === 'available' && <span className="text-[#35A853]">사용할 수 있는 이름이에요.</span>}
              {availability === 'error' && <span className="text-[#FF4F4F]">이름을 확인하지 못했어요. 잠시 후 다시 시도해주세요.</span>}
              {availability === 'idle' && username && !isValid && (
                <span className="text-[#8A8A8A]">영문 소문자, 숫자, 점, 밑줄을 3자 이상 입력해주세요.</span>
              )}
            </div>
          </div>
          <button
            type="button"
            className={`w-full rounded-xl py-3 text-base font-semibold transition-colors ${
              isButtonDisabled ? 'cursor-not-allowed bg-[#F1F1F1] text-[#B3B3B3]' : 'bg-[#B1FF8D] text-black'
            }`}
            onClick={handleSave}
            disabled={isButtonDisabled}
          >
            {isSaving ? '저장 중...' : '저장하고 프로필로 가기'}
          </button>
        </div>
      </div>
    );
  },
});

export default userSetUsernameRoute;
