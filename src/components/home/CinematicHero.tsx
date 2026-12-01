import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HeroBackdrop } from './HeroBackdrop';

interface CinematicHeroProps {
  isAuthenticated: boolean;
  displayName: string;
}

export function CinematicHero({ isAuthenticated, displayName }: CinematicHeroProps) {
  return (
    <section className="atlas-hero" aria-labelledby="home-title">
      <HeroBackdrop />
      <div className="atlas-hero__inner atlas-wrap">
        <div className="atlas-hero__copy">
          <h1 id="home-title">
            <span className="atlas-hero__brand">云桥司南</span>
            <span className="atlas-hero__promise">指引你的远程工作面</span>
          </h1>
          <p className="atlas-hero__description">
            融合东方智慧与现代安全连接。<br />
            让远程桌面、文件与可信设备，在同一片星海中相连。
          </p>
          <div className="atlas-hero__actions">
            <Link className="atlas-button" to={isAuthenticated ? '/sinan' : '/auth?mode=register'}>
              {isAuthenticated ? '进入司南' : '创建星云账号'} <ArrowUpRight aria-hidden="true" />
            </Link>
            <Link className="atlas-text-link" to={isAuthenticated ? '/downloads' : '/sinan'}>
              {isAuthenticated ? '下载客户端' : '探索司南'}
            </Link>
          </div>
          {isAuthenticated && <p className="atlas-hero__welcome">欢迎回来，{displayName}</p>}
        </div>
        <ul className="atlas-hero__topics" aria-label="核心功能">
          <li>远程桌面</li><li>可信设备</li><li>安全传输</li>
        </ul>
      </div>
    </section>
  );
}
