import { Link, useNavigate } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import IconLogo from '../assets/icons/symbol_linkku.svg?react';
import IconGoogle from '../assets/icons/symbol_google.png';
import { useAuth } from '../hooks/useAuth';

type AuthPageProps = {
  title: string;
  description: string;
  googleLabel: string;
  image: string;
  imageAlt: string;
  footer: ReactNode;
};

export default function AuthPage({
  title,
  description,
  googleLabel,
  image,
  imageAlt,
  footer,
}: AuthPageProps) {
  const navigate = useNavigate();
  const { signIn, isLoading } = useAuth();

  return (
    <main className="flex h-full min-h-0 flex-col bg-white p-6">
      <button
        type="button"
        className="w-fit"
        aria-label="홈으로 이동"
        onClick={() => navigate({ to: '/', search: {} })}
      >
        <IconLogo className="h-5 w-auto" aria-hidden />
      </button>

      <section className="flex min-h-0 flex-1 flex-col items-center pt-[76px] text-center">
        <div className="flex flex-col gap-2">
          <h1 className="text-[24px] font-bold leading-[1.25] text-[#171717]">{title}</h1>
          <p className="text-[13px] leading-5 text-[#8A8A8A]">{description}</p>
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center py-8">
          <img
            src={image}
            alt={imageAlt}
            className="max-h-[250px] w-full max-w-[300px] object-contain"
          />
        </div>

        <div className="w-full pb-[calc(env(safe-area-inset-bottom)+8px)]">
          <button
            type="button"
            className="ios-squircle flex min-h-12 w-full items-center justify-center gap-3 border border-[#E7E7E7] bg-white px-4 py-3 disabled:cursor-wait disabled:opacity-60"
            disabled={isLoading}
            onClick={() => signIn('google')}
          >
            <img src={IconGoogle} alt="" className="h-5 w-5" />
            <span className="text-[14px] font-semibold leading-none text-[#222222]">{googleLabel}</span>
          </button>
          <div className="mt-4 text-center text-[12px] leading-5 text-[#8A8A8A]">{footer}</div>
        </div>
      </section>
    </main>
  );
}

export const AuthSwitchLink = ({ to, children }: { to: '/logIn' | '/signUp'; children: ReactNode }) => (
  <Link to={to} className="ml-1 font-semibold text-[#516FFF]">
    {children}
  </Link>
);
