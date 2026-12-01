import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ConnectionPreview, RouteOptimizePreview } from './LivePreviews';
import { SectionHeading } from './SectionHeading';

export function FeaturesChess() {
  return (
    <section className="atlas-features atlas-wrap" aria-labelledby="features-title">
      <SectionHeading id="features-title" label="产品能力" title="专业级连接，清晰的使用体验。" />
      <article className="atlas-feature">
        <div className="atlas-feature__copy">
          <h3>为连接而生，为安全而稳。</h3>
          <p>身份、设备与传输分层校验，<br />让每一次远程接入清晰可控。</p>
          <Link to="/sinan" className="atlas-button">了解连接架构 <ArrowUpRight aria-hidden="true" /></Link>
        </div>
        <ConnectionPreview />
      </article>
      <article className="atlas-feature atlas-feature--reverse">
        <div className="atlas-feature__copy">
          <h3>让每一次连接，<br />都有更优路径。</h3>
          <p>结合网络状态评估连接路线，<br />把选择过程清楚呈现。</p>
          <Link to="/features" className="atlas-button">查看工作原理 <ArrowUpRight aria-hidden="true" /></Link>
        </div>
        <RouteOptimizePreview />
      </article>
    </section>
  );
}
