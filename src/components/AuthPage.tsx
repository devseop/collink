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
        <IconLogo className="h-[28px] w-auto" aria-hidden />
      </button>

      <section className="flex min-h-0 flex-1 flex-col items-center pt-[76px] text-center">
        <div>
          <h1 className="text-[28px] font-extrabold leading-[1.25] tracking-[-0.03em] text-[#222222]">{title}</h1>
          <p className="mt-[24px] text-[15px] font-medium leading-none text-[#777777]">{description}</p>
        </div>

        <div className="mt-[68px] flex justify-center">
          <img
            src={image}
            alt={imageAlt}
            className="h-[220px] w-[280px] object-contain"
          />
        </div>

        <div className="mt-[55px] w-full">
          <button
            type="button"
            className="ios-squircle flex h-12 w-full items-center justify-center gap-3 border border-[#DDDDDD] bg-white px-4 disabled:cursor-wait disabled:opacity-60"
            disabled={isLoading}
            onClick={() => signIn('google')}
          >
            <img src={IconGoogle} alt="" className="h-5 w-5" />
            <span className="text-[14px] font-semibold leading-none text-[#222222]">{googleLabel}</span>
          </button>
          <div className="mt-[38px] text-center text-[12px] font-medium leading-none text-[#9A9A9A]">{footer}</div>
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
