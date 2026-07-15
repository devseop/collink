import { createRoute } from '@tanstack/react-router';
import rootRoute from './root';
import ImageSignUp from '../assets/illusts/illust_welcomeBack.png';
import AuthPage, { AuthSwitchLink } from '../components/AuthPage';

const signUpRoute = createRoute({
  path: '/signUp',
  getParentRoute: () => rootRoute,
  component: () => (
    <AuthPage
      title="취향대로 꾸미는 링꾸"
      description="무료로 시작해보세요!"
      googleLabel="구글로 시작하기"
      image={ImageSignUp}
      imageAlt="링꾸를 꾸미는 일러스트"
      footer={
        <>
          이미 계정이 있으신가요?
          <AuthSwitchLink to="/logIn">로그인하기</AuthSwitchLink>
        </>
      }
    />
  ),
});

export default signUpRoute;
