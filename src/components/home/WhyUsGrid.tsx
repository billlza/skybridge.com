import { Layers3, ShieldCheck, Waypoints, Zap } from 'lucide-react';
import { SectionHeading } from './SectionHeading';

const reasons = [
  { title: '便捷接入', detail: '减少连接步骤', icon: Zap },
  { title: '克制的设计', detail: '状态清晰可读', icon: Layers3 },
  { title: '持续择优', detail: '依据网络状态调整', icon: Waypoints },
  { title: '安全优先', detail: '身份与权限分层校验', icon: ShieldCheck },
];

export function WhyUsGrid() {
  return (
    <section className="atlas-reasons atlas-wrap" aria-labelledby="reasons-title">
      <SectionHeading id="reasons-title" label="为什么选择司南" title="差别，体现在每一个细节里。" />
      <ul className="atlas-columns">
        {reasons.map(({ title, detail, icon: Icon }) => (
          <li key={title}><Icon aria-hidden="true" /><h3>{title}</h3><p>{detail}</p></li>
        ))}
      </ul>
    </section>
  );
}
