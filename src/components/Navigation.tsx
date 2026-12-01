import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/useAuth';
import { BRAND_NAME, PRODUCT_SHORT_NAME } from '../lib/branding';
import { getPreferredDisplayName } from '../lib/userDisplay';
import './navigation.css';

const items = [
  { to: '/', label: '首页' },
  { to: '/features', label: '功能特性' },
  { to: '/downloads', label: '下载' },
  { to: '/sinan', label: PRODUCT_SHORT_NAME },
  { to: '/contact', label: '联系我们' },
  { to: '/help', label: '帮助中心' },
];

export default function Navigation() {
  const { pathname } = useLocation();
  const { user, userProfile, signOut } = useAuth();
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(() => window.scrollY > 24);
  const [signingOut, setSigningOut] = useState(false);
  const [accountError, setAccountError] = useState('');
  const nav = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const expanded = menuPath === pathname;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuPath(null);
        trigger.current?.focus();
      }
    };
    const onOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !nav.current?.contains(event.target)) setMenuPath(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onOutside);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onOutside);
    };
  }, [expanded]);

  const close = () => setMenuPath(null);
  const leaveAccount = async () => {
    setSigningOut(true);
    setAccountError('');
    try {
      await signOut();
      close();
    } catch (error) {
      console.error('Sign out failed', error);
      setAccountError('退出登录失败，请重试。');
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <nav ref={nav} aria-label="主导航" className="site-navigation"
      data-solid={pathname !== '/' || scrolled || expanded}>
      <div className="site-navigation__inner">
        <Link to="/" className="site-navigation__brand" onClick={close}>
          <img src="/media/sinan-atlas-mark.png" width="54" height="57" alt="" />
          <span>{BRAND_NAME}</span>
        </Link>
        <button type="button" ref={trigger} className="site-navigation__toggle"
          aria-expanded={expanded} aria-controls="site-navigation-links"
          aria-label={expanded ? '关闭导航' : '打开导航'} onClick={() => setMenuPath(expanded ? null : pathname)}>
          {expanded ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <div id="site-navigation-links" className="site-navigation__menu" data-expanded={expanded}>
          <div className="site-navigation__links">
            {items.map(({ to, label }) => (
              <NavLink key={to} to={to} end onClick={close}>{label}</NavLink>
            ))}
          </div>
          <div className="site-navigation__account">
            {user ? <>
              <Link to="/profile" onClick={close} className="site-navigation__profile">
                {getPreferredDisplayName(user, userProfile)} · 个人资料
              </Link>
              <button type="button" className="site-navigation__outlined" onClick={leaveAccount} disabled={signingOut}>
                {signingOut ? '正在退出…' : '退出登录'}
              </button>
              {accountError && <span role="alert">{accountError}</span>}
            </> : <>
              <Link to="/auth?mode=login" onClick={close}>登录</Link>
              <Link to="/auth?mode=register" onClick={close} className="site-navigation__outlined">注册星云账号</Link>
            </>}
          </div>
        </div>
      </div>
    </nav>
  );
}
