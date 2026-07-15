import { createRoute } from '@tanstack/react-router';
import rootRoute from './root';
import ImageLogIn from '../assets/illusts/illust_signUp.png';
import AuthPage, { AuthSwitchLink } from '../components/AuthPage';

const logInRoute = createRoute({
  path: '/logIn',
  getParentRoute: () => rootRoute,
  component: () => (
    <AuthPage
      title="돌아온 걸 환영해요"
      description="로그인하고 링꾸를 완성해보세요"
      googleLabel="구글로 이어하기"
      image={ImageLogIn}
      imageAlt="돌아온 사용자를 반기는 링꾸 일러스트"
      footer={
        <>
          아직 계정이 없으신가요?
          <AuthSwitchLink to="/signUp">회원가입하기</AuthSwitchLink>
        </>
      }
    />
  ),
});

export default logInRoute;
