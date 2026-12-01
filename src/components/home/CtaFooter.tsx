import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND_NAME } from '../../lib/branding';
import { CinematicBackdrop } from './CinematicBackdrop';

export function CtaFooter() {
  return (
    <section className="atlas-footer" aria-labelledby="cta-title">
      <CinematicBackdrop />
      <div className="atlas-wrap atlas-footer__inner">
        <div className="atlas-footer__cta">
          <h2 id="cta-title">你的下一次连接，<br />从这里开始。</h2>
          <p>探索司南如何连接你的设备与工作。</p>
          <div className="atlas-footer__actions">
            <Link className="atlas-button" to="/contact">预约演示 <ArrowUpRight aria-hidden="true" /></Link>
            <Link className="atlas-button atlas-button--outline" to="/features">查看方案</Link>
          </div>
        </div>
        <footer className="atlas-footer__links">
          <span>© 2026 {BRAND_NAME}</span>
          <nav aria-label="页脚导航">
            <Link to="/privacy">隐私政策</Link><Link to="/terms">服务条款</Link><Link to="/contact">联系我们</Link>
          </nav>
        </footer>
      </div>
    </section>
  );
}
